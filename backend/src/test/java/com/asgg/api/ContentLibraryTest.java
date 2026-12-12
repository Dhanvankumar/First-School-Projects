package com.asgg.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import java.util.List;
import java.util.UUID;
import org.hamcrest.Matchers;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ContentLibraryTest {

    private static final String API = "/api/v1";
    @Autowired MockMvc mvc;

    private String login(String email, String password) throws Exception {
        String body = mvc.perform(post(API + "/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"%s\",\"password\":\"%s\"}".formatted(email, password)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return "Bearer " + JsonPath.<String>read(body, "$.accessToken");
    }

    private String token(String email) throws Exception { return login(email, "Password@123"); }

    private String pdf(String auth, String title, String classId) throws Exception {
        var req = multipart(API + "/content")
                .file(new MockMultipartFile("file", "notes.pdf", "application/pdf", "%PDF-1.4 test".getBytes()))
                .param("title", title).header("Authorization", auth);
        if (classId != null) req.param("classId", classId);
        String body = mvc.perform(req).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    @Test
    void contentReachesOnlyTheClassItIsPlacedInAndNeverAnotherSchool() throws Exception {
        String admin = token("schooladmin@asgg.in");
        String teacher = token("teacher@asgg.in");
        String student = token("student@asgg.in");
        String students = mvc.perform(get(API + "/people?role=STUDENT").header("Authorization", admin)).andReturn().getResponse().getContentAsString();
        String classId = JsonPath.<List<String>>read(students, "$[?(@.email == 'student@asgg.in')].classId").getFirst();

        String unassigned = pdf(admin, "Draft notes", null);
        String placed = pdf(admin, "Class notes", classId);
        String video = JsonPath.read(mvc.perform(post(API + "/content/video").header("Authorization", admin)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"Lecture 1\",\"url\":\"https://example.com/watch?v=1\",\"classId\":\"%s\"}".formatted(classId)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString(), "$.id");

        // Staff see everything; the student sees only what sits in their class.
        mvc.perform(get(API + "/content").header("Authorization", admin)).andExpect(jsonPath("$[?(@.id == '%s')]".formatted(unassigned), Matchers.hasSize(1)));
        mvc.perform(get(API + "/content").header("Authorization", student))
                .andExpect(jsonPath("$[?(@.id == '%s')]".formatted(placed), Matchers.hasSize(1)))
                .andExpect(jsonPath("$[?(@.id == '%s')]".formatted(video), Matchers.hasSize(1)))
                .andExpect(jsonPath("$[?(@.id == '%s')]".formatted(unassigned), Matchers.hasSize(0)));
        mvc.perform(get(API + "/content/" + placed + "/file").header("Authorization", student))
                .andExpect(status().isOk()).andExpect(header().string("Content-Type", "application/pdf"));
        mvc.perform(get(API + "/content/" + unassigned + "/file").header("Authorization", student)).andExpect(status().isNotFound());

        // Students cannot write; a teacher cannot change an admin's item.
        mvc.perform(delete(API + "/content/" + placed).header("Authorization", student)).andExpect(status().isForbidden());
        mvc.perform(delete(API + "/content/" + placed).header("Authorization", teacher)).andExpect(status().isForbidden());

        // Bad uploads and links are rejected.
        mvc.perform(multipart(API + "/content").file(new MockMultipartFile("file", "fake.pdf", "application/pdf", "not a pdf".getBytes()))
                .param("title", "Fake").header("Authorization", admin)).andExpect(status().isUnprocessableContent());
        mvc.perform(post(API + "/content/video").header("Authorization", admin).contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"Bad\",\"url\":\"javascript:alert(1)\"}")).andExpect(status().isUnprocessableContent());

        // Another school's admin sees none of it and cannot reach it by id.
        String schools = mvc.perform(get(API + "/schools?size=50").header("Authorization", token("superadmin@asgg.in"))).andReturn().getResponse().getContentAsString();
        String other = JsonPath.<List<String>>read(schools, "$.content[?(@.city != 'Hajipur' && @.status == 'ACTIVE')].id").getFirst();
        String email = "content.admin." + UUID.randomUUID().toString().substring(0, 8) + "@asgg.in";
        mvc.perform(post(API + "/people").header("Authorization", token("superadmin@asgg.in")).contentType(MediaType.APPLICATION_JSON)
                .content(("{\"fullName\":\"Other Admin\",\"email\":\"%s\",\"role\":\"SCHOOL_ADMIN\",\"schoolId\":\"%s\",\"password\":\"Welcome123\"}").formatted(email, other)))
                .andExpect(status().isCreated());
        String outsider = login(email, "Welcome123");
        mvc.perform(get(API + "/content").header("Authorization", outsider)).andExpect(jsonPath("$", Matchers.hasSize(0)));
        mvc.perform(get(API + "/content/" + placed + "/file").header("Authorization", outsider)).andExpect(status().isNotFound());
        mvc.perform(patch(API + "/content/" + placed).header("Authorization", outsider).contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"Hijacked\"}")).andExpect(status().isNotFound());

        // Hiding an item removes it from the student's view without deleting it.
        mvc.perform(patch(API + "/content/" + placed).header("Authorization", admin).contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"Class notes\",\"classId\":\"%s\",\"published\":false}".formatted(classId))).andExpect(status().isOk());
        mvc.perform(get(API + "/content").header("Authorization", student)).andExpect(jsonPath("$[?(@.id == '%s')]".formatted(placed), Matchers.hasSize(0)));
        mvc.perform(get(API + "/content/" + placed + "/file").header("Authorization", student)).andExpect(status().isNotFound());
        mvc.perform(get(API + "/content").header("Authorization", admin)).andExpect(jsonPath("$[?(@.id == '%s')]".formatted(placed), Matchers.hasSize(1)));

        // Moving an item into a class makes it visible; deleting removes it.
        mvc.perform(patch(API + "/content/" + unassigned).header("Authorization", admin).contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"Draft notes\",\"classId\":\"%s\"}".formatted(classId))).andExpect(status().isOk());
        mvc.perform(get(API + "/content/" + unassigned + "/file").header("Authorization", student)).andExpect(status().isOk());
        for (String id : List.of(unassigned, placed, video)) {
            mvc.perform(delete(API + "/content/" + id).header("Authorization", admin)).andExpect(status().isNoContent());
        }
    }
}
