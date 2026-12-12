package com.asgg.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SchoolThemeTest {

    private static final String API = "/api/v1";
    @Autowired MockMvc mvc;

    private String token(String email) throws Exception {
        String body = mvc.perform(post(API + "/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"%s\",\"password\":\"Password@123\"}".formatted(email)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return "Bearer " + JsonPath.<String>read(body, "$.accessToken");
    }

    private int setTheme(String auth, String schoolId, String theme) throws Exception {
        return mvc.perform(patch(API + "/schools/" + schoolId + "/theme").header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON).content("{\"theme\":\"%s\"}".formatted(theme)))
                .andReturn().getResponse().getStatus();
    }

    @Test
    void aSchoolAdminThemesOnlyTheirOwnSchool() throws Exception {
        String superAdmin = token("superadmin@asgg.in");
        String schoolAdmin = token("schooladmin@asgg.in");
        String me = mvc.perform(get(API + "/auth/me").header("Authorization", schoolAdmin))
                .andReturn().getResponse().getContentAsString();
        String own = JsonPath.read(me, "$.schoolId");
        String list = mvc.perform(get(API + "/schools?size=50").header("Authorization", superAdmin))
                .andReturn().getResponse().getContentAsString();
        String other = JsonPath.<List<String>>read(list, "$.content[?(@.id != '" + own + "')].id").getFirst();

        org.junit.jupiter.api.Assertions.assertEquals(204, setTheme(schoolAdmin, own, "emerald"));
        org.junit.jupiter.api.Assertions.assertEquals(404, setTheme(schoolAdmin, other, "emerald"));
        org.junit.jupiter.api.Assertions.assertEquals(422, setTheme(schoolAdmin, own, "neon-pink"));
        org.junit.jupiter.api.Assertions.assertEquals(404, setTheme(token("student@asgg.in"), own, "rose"));

        mvc.perform(get(API + "/auth/me").header("Authorization", schoolAdmin))
                .andExpect(jsonPath("$.schoolTheme").value("emerald"));
        org.junit.jupiter.api.Assertions.assertEquals(204, setTheme(superAdmin, other, "sunset"));
    }

    @Test
    void schoolPageContentIsEditableOnlyByItsOwnAdminAndShowsPublicly() throws Exception {
        String schoolAdmin = token("schooladmin@asgg.in");
        String own = JsonPath.read(mvc.perform(get(API + "/auth/me").header("Authorization", schoolAdmin))
                .andReturn().getResponse().getContentAsString(), "$.schoolId");
        String list = mvc.perform(get(API + "/schools?size=50").header("Authorization", token("superadmin@asgg.in")))
                .andReturn().getResponse().getContentAsString();
        String other = JsonPath.<List<String>>read(list, "$.content[?(@.id != '" + own + "')].id").getFirst();
        String body = "{\"tagline\":\"Learning by the Ganga\",\"about\":\"A small school with big dreams.\"}";

        mvc.perform(patch(API + "/schools/" + own + "/profile").header("Authorization", schoolAdmin)
                .contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isNoContent());
        mvc.perform(patch(API + "/schools/" + other + "/profile").header("Authorization", schoolAdmin)
                .contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isNotFound());
        mvc.perform(get(API + "/public/schools"))
                .andExpect(jsonPath("$[?(@.id == '" + own + "')].tagline").value("Learning by the Ganga"));
    }
}
