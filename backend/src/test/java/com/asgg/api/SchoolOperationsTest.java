package com.asgg.api;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SchoolOperationsTest {

    private static final String API = "/api/v1";

    @Autowired
    MockMvc mvc;

    String login(String email, String password) throws Exception {
        String body = mvc.perform(post(API + "/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"password\":\"%s\"}".formatted(email, password)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return "Bearer " + JsonPath.<String>read(body, "$.accessToken");
    }

    String token(String email) throws Exception {
        return login(email, "Password@123");
    }

    ResultActions json(org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder b, String auth, String body) throws Exception {
        return mvc.perform(b.header("Authorization", auth).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    String read(ResultActions r, String path) throws Exception {
        return JsonPath.read(r.andReturn().getResponse().getContentAsString(), path);
    }

    @Test
    void aSchoolRunsAClassFromSubjectsToResults() throws Exception {
        String admin = token("schooladmin@asgg.in");
        String teacher = token("teacher@asgg.in");
        String student = token("student@asgg.in");

        String students = mvc.perform(get(API + "/people?role=STUDENT").header("Authorization", admin)).andReturn().getResponse().getContentAsString();
        String studentId = JsonPath.<List<String>>read(students, "$[?(@.email == 'student@asgg.in')].id").getFirst();
        String classId = JsonPath.<List<String>>read(students, "$[?(@.email == 'student@asgg.in')].classId").getFirst();
        String teachers = mvc.perform(get(API + "/people?role=TEACHER").header("Authorization", admin)).andReturn().getResponse().getContentAsString();
        String teacherId = JsonPath.<List<String>>read(teachers, "$[?(@.email == 'teacher@asgg.in')].id").getFirst();

        // Subjects and who teaches them.
        String subject = read(json(post(API + "/academics/subjects"), admin, "{\"name\":\"Mathematics\"}").andExpect(status().isCreated()), "$.id");
        json(post(API + "/academics/subjects"), admin, "{\"name\":\"mathematics\"}").andExpect(status().isUnprocessableContent());
        json(put(API + "/academics/classes/" + classId + "/subjects"), admin,
                "{\"subjectId\":\"%s\",\"teacherId\":\"%s\"}".formatted(subject, teacherId)).andExpect(status().isOk());

        // Teacher sees the class they now teach, and nothing else.
        mvc.perform(get(API + "/me/teaching").header("Authorization", teacher))
                .andExpect(jsonPath("$[0].subjects", contains("Mathematics")));
        mvc.perform(get(API + "/academics/classes").header("Authorization", teacher))
                .andExpect(jsonPath("$[?(@.id == '%s')]".formatted(classId), hasSize(1)));

        // Timetable.
        json(post(API + "/academics/classes/" + classId + "/timetable"), admin,
                "{\"weekday\":1,\"period\":1,\"subjectId\":\"%s\",\"teacherId\":\"%s\",\"startsAt\":\"09:00\",\"endsAt\":\"09:45\"}".formatted(subject, teacherId))
                .andExpect(status().isCreated());
        json(post(API + "/academics/classes/" + classId + "/timetable"), admin,
                "{\"weekday\":1,\"period\":2,\"subjectId\":\"%s\",\"startsAt\":\"10:00\",\"endsAt\":\"09:00\"}".formatted(subject))
                .andExpect(status().isUnprocessableContent());

        // Attendance, assignment, exam and marks by the teacher.
        String today = LocalDate.now().toString();
        json(put(API + "/academics/classes/" + classId + "/attendance"), teacher,
                "{\"date\":\"%s\",\"records\":[{\"studentId\":\"%s\",\"status\":\"LATE\"}]}".formatted(today, studentId)).andExpect(status().isOk());
        json(put(API + "/academics/classes/" + classId + "/attendance"), teacher,
                "{\"date\":\"%s\",\"records\":[{\"studentId\":\"%s\",\"status\":\"PRESENT\"}]}".formatted(LocalDate.now().plusDays(2), studentId))
                .andExpect(status().isUnprocessableContent());
        json(post(API + "/academics/assignments"), teacher,
                "{\"classId\":\"%s\",\"subjectId\":\"%s\",\"kind\":\"HOMEWORK\",\"title\":\"Chapter 1 exercises\",\"dueOn\":\"%s\"}".formatted(classId, subject, LocalDate.now().plusDays(3)))
                .andExpect(status().isCreated());
        json(post(API + "/academics/exams"), teacher,
                "{\"classId\":\"%s\",\"subjectId\":\"%s\",\"name\":\"Unit test 1\",\"examDate\":\"%s\",\"maxMarks\":50}".formatted(classId, subject, LocalDate.now().minusDays(1)))
                .andExpect(status().isCreated());
        String examId = read(mvc.perform(get(API + "/academics/exams?classId=" + classId).header("Authorization", teacher)), "$[0].id");
        json(put(API + "/academics/exams/" + examId + "/results"), teacher,
                "{\"results\":[{\"studentId\":\"%s\",\"marks\":51}]}".formatted(studentId)).andExpect(status().isUnprocessableContent());
        json(put(API + "/academics/exams/" + examId + "/results"), teacher,
                "{\"results\":[{\"studentId\":\"%s\",\"marks\":42.5}]}".formatted(studentId)).andExpect(status().isOk());

        // The student sees all of it.
        mvc.perform(get(API + "/me/overview").header("Authorization", student))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.subjects[0].subjectName").value("Mathematics"))
                .andExpect(jsonPath("$.timetable", hasSize(1)))
                .andExpect(jsonPath("$.assignments[0].title").value("Chapter 1 exercises"))
                .andExpect(jsonPath("$.attendance.late").value(1))
                .andExpect(jsonPath("$.attendance.percentage").value(100))
                .andExpect(jsonPath("$.results[0].marks").value(42.5));

        // A parent linked to the child sees the same; an unlinked parent cannot.
        json(post(API + "/people"), admin, ("{\"fullName\":\"Meena Devi\",\"email\":\"meena.parent@asgg.in\",\"role\":\"PARENT\","
                + "\"childId\":\"%s\",\"password\":\"Welcome123\"}").formatted(studentId)).andExpect(status().isCreated());
        String parent = login("meena.parent@asgg.in", "Welcome123");
        mvc.perform(get(API + "/me/children").header("Authorization", parent)).andExpect(jsonPath("$[0].id").value(studentId));
        mvc.perform(get(API + "/me/overview?studentId=" + studentId).header("Authorization", parent))
                .andExpect(jsonPath("$.attendance.total").value(1));
        mvc.perform(get(API + "/me/overview?studentId=" + UUID.randomUUID()).header("Authorization", parent)).andExpect(status().isNotFound());

        // A parent created without a child can be linked afterwards; only within the school.
        String lone = read(json(post(API + "/people"), admin, "{\"fullName\":\"Lone Parent\",\"email\":\"lone.parent@asgg.in\",\"role\":\"PARENT\",\"password\":\"Welcome123\"}").andExpect(status().isCreated()), "$.id");
        json(post(API + "/people/" + lone + "/children"), admin, "{\"studentId\":\"%s\"}".formatted(studentId)).andExpect(status().isNoContent());
        json(post(API + "/people/" + lone + "/children"), admin, "{\"studentId\":\"%s\"}".formatted(UUID.randomUUID())).andExpect(status().isUnprocessableContent());

        // Students cannot write.
        json(put(API + "/academics/classes/" + classId + "/attendance"), student,
                "{\"date\":\"%s\",\"records\":[{\"studentId\":\"%s\",\"status\":\"PRESENT\"}]}".formatted(today, studentId)).andExpect(status().isForbidden());
    }

    @Test
    void anotherSchoolsAdminSeesNoneOfThisSchool() throws Exception {
        String superAdmin = token("superadmin@asgg.in");
        String schools = mvc.perform(get(API + "/schools?size=50").header("Authorization", superAdmin)).andReturn().getResponse().getContentAsString();
        String other = JsonPath.<List<String>>read(schools, "$.content[?(@.city != 'Hajipur' && @.status == 'ACTIVE')].id").getFirst();
        String email = "other.admin." + UUID.randomUUID().toString().substring(0, 8) + "@asgg.in";
        json(post(API + "/people"), superAdmin, ("{\"fullName\":\"Other Admin\",\"email\":\"%s\",\"role\":\"SCHOOL_ADMIN\","
                + "\"schoolId\":\"%s\",\"password\":\"Welcome123\"}").formatted(email, other)).andExpect(status().isCreated());
        String outsider = login(email, "Welcome123");

        String hajipur = token("schooladmin@asgg.in");
        String hajipurClass = read(mvc.perform(get(API + "/academics/classes").header("Authorization", hajipur)), "$[0].id");
        String hajipurStudent = read(mvc.perform(get(API + "/people?role=STUDENT").header("Authorization", hajipur)), "$[0].id");

        mvc.perform(get(API + "/academics/classes/" + hajipurClass + "/attendance?date=" + LocalDate.now()).header("Authorization", outsider))
                .andExpect(status().isNotFound());
        mvc.perform(get(API + "/academics/classes/" + hajipurClass + "/timetable").header("Authorization", outsider)).andExpect(status().isNotFound());
        json(post(API + "/academics/assignments"), outsider,
                "{\"classId\":\"%s\",\"kind\":\"HOMEWORK\",\"title\":\"Sneaky\",\"dueOn\":\"%s\"}".formatted(hajipurClass, LocalDate.now().plusDays(1))).andExpect(status().isNotFound());
        mvc.perform(get(API + "/people?role=STUDENT&schoolId=" + UUID.randomUUID()).header("Authorization", outsider)).andExpect(status().isForbidden());
        mvc.perform(get(API + "/people?role=STUDENT").header("Authorization", outsider))
                .andExpect(jsonPath("$[*].id", not(hasItem(hajipurStudent))));
        json(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch(API + "/people/" + hajipurStudent), outsider, "{\"enabled\":false}")
                .andExpect(status().isNotFound());
        // Teachers cannot create people; a school admin cannot create another school admin.
        json(post(API + "/people"), hajipur, "{\"fullName\":\"New Admin\",\"email\":\"x.admin@asgg.in\",\"role\":\"SCHOOL_ADMIN\",\"password\":\"Welcome123\"}")
                .andExpect(status().isForbidden());
        json(post(API + "/people"), token("teacher@asgg.in"), "{\"fullName\":\"New Student\",\"email\":\"x.student@asgg.in\",\"role\":\"STUDENT\",\"password\":\"Welcome123\"}")
                .andExpect(status().isForbidden());
    }

    @Test
    void schoolNoticesStayWithinTheSchoolThatPublishedThem() throws Exception {
        String hajipur = token("schooladmin@asgg.in");
        json(post(API + "/notices"), hajipur, "{\"title\":\"Parent meeting\",\"body\":\"Saturday 10am in the hall.\",\"category\":\"GENERAL\",\"schoolId\":\"" + UUID.randomUUID() + "\"}")
                .andExpect(status().isCreated());
        mvc.perform(get(API + "/public/notices")).andExpect(jsonPath("$[?(@.title == 'Parent meeting')].schoolName", hasItem("Ganga Ghaat Mini School, Hajipur")));
        // Deleting central notices is not for school staff.
        String central = token("superadmin@asgg.in");
        json(post(API + "/notices"), central, "{\"title\":\"Network holiday\",\"body\":\"Closed on Monday.\",\"category\":\"GENERAL\"}").andExpect(status().isCreated());
        String id = JsonPath.<List<String>>read(mvc.perform(get(API + "/public/notices")).andReturn().getResponse().getContentAsString(), "$[?(@.title == 'Network holiday')].id").getFirst();
        mvc.perform(delete(API + "/notices/" + id).header("Authorization", hajipur)).andExpect(status().isNotFound());
    }
}
