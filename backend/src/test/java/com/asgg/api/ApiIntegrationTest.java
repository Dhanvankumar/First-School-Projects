package com.asgg.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ApiIntegrationTest {

    private static final String API = "/api/v1";
    private static final String PASSWORD = "Password@123";

    @Autowired
    MockMvc mvc;

    record Session(String accessToken, Cookie refresh, Cookie xsrf) {
        String bearer() {
            return "Bearer " + accessToken;
        }
    }

    Session login(String email) throws Exception {
        MvcResult result = mvc.perform(post(API + "/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"password\":\"%s\"}".formatted(email, PASSWORD)))
                .andExpect(status().isOk())
                .andReturn();
        String token = JsonPath.read(result.getResponse().getContentAsString(), "$.accessToken");
        return new Session(token, result.getResponse().getCookie("refresh_token"),
                result.getResponse().getCookie("XSRF-TOKEN"));
    }

    // ---- Authentication ----

    @Test
    void loginRejectsWrongPassword() throws Exception {
        mvc.perform(post(API + "/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"superadmin@asgg.in\",\"password\":\"nope\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.title").value("Bad credentials"));
    }

    @Test
    void loginReturnsSessionWithHttpOnlyRefreshCookieAndCsrfCookie() throws Exception {
        MvcResult result = mvc.perform(post(API + "/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"SuperAdmin@asgg.in\",\"password\":\"Password@123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.expiresIn").value(900))
                .andExpect(jsonPath("$.user.role").value("SUPER_ADMIN"))
                .andExpect(jsonPath("$.user.permissions", hasItem("school:create")))
                .andExpect(jsonPath("$.refreshToken").doesNotExist())
                .andReturn();

        List<String> cookies = result.getResponse().getHeaders("Set-Cookie");
        assertThat(cookies).anySatisfy(c -> assertThat(c).startsWith("refresh_token=").contains("HttpOnly")
                .contains("SameSite=Strict").contains("Path=/api/v1/auth"));
        assertThat(cookies).anySatisfy(c -> assertThat(c).startsWith("XSRF-TOKEN=").doesNotContain("HttpOnly"));
    }

    @Test
    void protectedEndpointsNeedAToken() throws Exception {
        mvc.perform(get(API + "/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string("WWW-Authenticate", "Bearer"))
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
        mvc.perform(get(API + "/auth/me").header("Authorization", "Bearer not-a-jwt"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void refreshNeedsCsrfRotatesTheTokenAndDetectsReuse() throws Exception {
        Session session = login("teacher@asgg.in");

        // No X-XSRF-TOKEN header: rejected.
        mvc.perform(post(API + "/auth/refresh").cookie(session.refresh(), session.xsrf()))
                .andExpect(status().isForbidden());

        MvcResult rotated = mvc.perform(post(API + "/auth/refresh").cookie(session.refresh(), session.xsrf())
                        .header("X-XSRF-TOKEN", session.xsrf().getValue()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.email").value("teacher@asgg.in"))
                .andReturn();
        Cookie newRefresh = rotated.getResponse().getCookie("refresh_token");
        assertThat(newRefresh.getValue()).isNotEqualTo(session.refresh().getValue());

        // Replaying the old token is treated as theft: it fails and the whole family is revoked.
        mvc.perform(post(API + "/auth/refresh").cookie(session.refresh(), session.xsrf())
                        .header("X-XSRF-TOKEN", session.xsrf().getValue()))
                .andExpect(status().isUnauthorized());
        mvc.perform(post(API + "/auth/refresh").cookie(newRefresh, session.xsrf())
                        .header("X-XSRF-TOKEN", session.xsrf().getValue()))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void logoutRevokesTheRefreshToken() throws Exception {
        Session session = login("parent@asgg.in");
        mvc.perform(post(API + "/auth/logout").cookie(session.refresh(), session.xsrf())
                        .header("X-XSRF-TOKEN", session.xsrf().getValue()))
                .andExpect(status().isNoContent());
        mvc.perform(post(API + "/auth/refresh").cookie(session.refresh(), session.xsrf())
                        .header("X-XSRF-TOKEN", session.xsrf().getValue()))
                .andExpect(status().isUnauthorized());
    }

    // ---- Schools ----

    @Test
    void superAdminListsSchoolsWithSearchSortAndPaging() throws Exception {
        Session admin = login("superadmin@asgg.in");
        mvc.perform(get(API + "/schools").param("page", "0").param("size", "3").param("sort", "name,asc")
                        .header("Authorization", admin.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(3)))
                .andExpect(jsonPath("$.number").value(0))
                .andExpect(jsonPath("$.size").value(3))
                .andExpect(jsonPath("$.content[0].name").value("Ganga Ghaat Mini School, Ara"));

        mvc.perform(get(API + "/schools").param("q", "hajipur").header("Authorization", admin.bearer()))
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].adminEmail").value("schooladmin@asgg.in"))
                .andExpect(jsonPath("$.content[0].studentCount").isNumber());

        mvc.perform(get(API + "/schools").param("status", "SUSPENDED").header("Authorization", admin.bearer()))
                .andExpect(jsonPath("$.content[*].status", everyItem(org.hamcrest.Matchers.is("SUSPENDED"))));
    }

    @Test
    void studentsCannotReadTheSchoolNetwork() throws Exception {
        Session student = login("student@asgg.in");
        mvc.perform(get(API + "/schools").header("Authorization", student.bearer()))
                .andExpect(status().isForbidden());
        mvc.perform(get(API + "/analytics/platform/overview").param("from", "2026-11-01").param("to", "2026-11-30")
                        .header("Authorization", student.bearer()))
                .andExpect(status().isForbidden());
    }

    @Test
    void createSchoolValidatesLikeTheFrontendForm() throws Exception {
        Session admin = login("superadmin@asgg.in");
        mvc.perform(post(API + "/schools").header("Authorization", admin.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"X\",\"code\":\"a b\",\"board\":\"Nope\",\"phone\":\"123\"}"))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.errors.name").exists())
                .andExpect(jsonPath("$.errors.code").exists())
                .andExpect(jsonPath("$.errors.board").exists())
                .andExpect(jsonPath("$.errors.phone[0]").value("Enter a valid 10-digit Indian mobile number"));

        String body = """
                {"name":"Ganga Ghaat Mini School, Siwan","code":"ggh-siw1","board":"CBSE","city":"Siwan",
                 "district":"Siwan","state":"Bihar","phone":"9876543210","email":"siwan@asgg.in",
                 "adminName":"Kiran Devi","adminEmail":"kiran.siwan@asgg.in","adminPhone":"+91 9876501234"}
                """;
        mvc.perform(post(API + "/schools").header("Authorization", admin.bearer())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.code").value("GGH-SIW1"))
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.adminName").value("Kiran Devi"));

        mvc.perform(post(API + "/schools").header("Authorization", admin.bearer())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.errors.code[0]").value("This school code is already in use"));
    }

    @Test
    void suspendingRequiresAReason() throws Exception {
        Session admin = login("superadmin@asgg.in");
        String id = firstSchoolId(admin, "PENDING");
        mvc.perform(patch(API + "/schools/status").header("Authorization", admin.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"ids\":[\"%s\"],\"status\":\"SUSPENDED\",\"reason\":\"short\"}".formatted(id)))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.errors.reason").exists());
        mvc.perform(patch(API + "/schools/status").header("Authorization", admin.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"ids\":[\"%s\"],\"status\":\"ACTIVE\"}".formatted(id)))
                .andExpect(status().isNoContent());
    }

    // ---- Classes (school scoping) ----

    @Test
    void schoolAdminsOnlySeeTheirOwnSchoolsClasses() throws Exception {
        Session schoolAdmin = login("schooladmin@asgg.in");
        String ownSchool = JsonPath.read(mvc.perform(get(API + "/auth/me")
                .header("Authorization", schoolAdmin.bearer())).andReturn().getResponse().getContentAsString(),
                "$.schoolId");

        mvc.perform(get(API + "/schools/" + ownSchool + "/classes").header("Authorization", schoolAdmin.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("Class 6"));

        mvc.perform(post(API + "/schools/" + ownSchool + "/classes").header("Authorization", schoolAdmin.bearer())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"class 6\",\"section\":\"a\"}"))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.errors.name[0]").value("This class and section already exist at this school"));

        Session admin = login("superadmin@asgg.in");
        String otherSchool = JsonPath.<List<Map<String, String>>>read(mvc.perform(get(API + "/schools/options")
                        .header("Authorization", admin.bearer())).andReturn().getResponse().getContentAsString(), "$")
                .stream().map(o -> o.get("id")).filter(schoolId -> !schoolId.equals(ownSchool)).findFirst().orElseThrow();
        mvc.perform(get(API + "/schools/" + otherSchool + "/classes").header("Authorization", schoolAdmin.bearer()))
                .andExpect(status().isForbidden());
    }

    // ---- Student learning ----

    @Test
    void studentProgressIsIdempotentAndEnrollmentChecked() throws Exception {
        Session student = login("student@asgg.in");
        String activity = mvc.perform(get(API + "/students/me/activity").header("Authorization", student.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.studentName").value("Aditya Raj"))
                .andExpect(jsonPath("$.weeklyActivity", hasSize(7)))
                .andExpect(jsonPath("$.courses[*].courseId", hasItem("ssc")))
                .andReturn().getResponse().getContentAsString();
        List<Number> watched = JsonPath.read(activity,
                "$.courses[?(@.courseId == 'ssc')].lessonWatchSeconds['ssc-m4-l2']");
        long target = (watched.isEmpty() ? 0 : watched.getFirst().longValue()) + 120;

        String progressUrl = API + "/students/me/courses/ssc/lessons/ssc-m4-l2/progress";
        String first = mvc.perform(put(progressUrl).header("Authorization", student.bearer())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"watchedSeconds\": %d.7}".formatted(target)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.recentActivity[0].action", containsString("Watched")))
                .andReturn().getResponse().getContentAsString();
        String repeat = mvc.perform(put(progressUrl).header("Authorization", student.bearer())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"watchedSeconds\": %d}".formatted(target)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        assertThat((Number) JsonPath.read(repeat, "$.totalWatchTimeSeconds"))
                .isEqualTo(JsonPath.read(first, "$.totalWatchTimeSeconds"));

        mvc.perform(put(progressUrl).header("Authorization", student.bearer())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"completed\": true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.courses[?(@.courseId == 'ssc')].completedLessonIds[*]", hasItem("ssc-m4-l2")))
                .andExpect(jsonPath("$.currentStreakDays").value(org.hamcrest.Matchers.greaterThanOrEqualTo(1)));

        mvc.perform(put(API + "/students/me/courses/jee/lessons/jee-m1-l1/progress")
                        .header("Authorization", student.bearer())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"completed\": true}"))
                .andExpect(status().isNotFound());
        mvc.perform(put(progressUrl).header("Authorization", student.bearer())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"completed\": false}"))
                .andExpect(status().isUnprocessableContent());
        mvc.perform(put(progressUrl).header("Authorization", student.bearer())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"watchedSeconds\": -5}"))
                .andExpect(status().isUnprocessableContent());
    }

    @Test
    void onlyStudentsHaveLearningActivity() throws Exception {
        Session teacher = login("teacher@asgg.in");
        mvc.perform(get(API + "/students/me/activity").header("Authorization", teacher.bearer()))
                .andExpect(status().isForbidden());
    }

    // ---- Dashboards and analytics ----

    @Test
    void dashboardsAreScopedToTheCaller() throws Exception {
        mvc.perform(get(API + "/dashboard/summary").header("Authorization", login("schooladmin@asgg.in").bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Hello, Ravi"))
                .andExpect(jsonPath("$.subtitle").value("Ganga Ghaat Mini School, Hajipur"))
                .andExpect(jsonPath("$.cards[*].key", hasItem("students")));
        mvc.perform(get(API + "/dashboard/summary").header("Authorization", login("parent@asgg.in").bearer()))
                .andExpect(jsonPath("$.cards", not(hasSize(0))))
                .andExpect(jsonPath("$.cards[0].label", containsString("Aditya")));
    }

    @Test
    void platformAnalyticsMatchTheFrontendContract() throws Exception {
        Session admin = login("superadmin@asgg.in");
        mvc.perform(get(API + "/analytics/platform/overview").param("from", "2026-11-01").param("to", "2026-11-30")
                        .header("Authorization", admin.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalSchools.value").isNumber())
                .andExpect(jsonPath("$.totalSchools.previous").doesNotExist())
                .andExpect(jsonPath("$.videoWatchHours.previous").isNumber())
                .andExpect(jsonPath("$.generatedAt").isString());
        mvc.perform(get(API + "/analytics/platform/trends").param("from", "2026-11-01").param("to", "2026-11-30")
                        .header("Authorization", admin.bearer()))
                .andExpect(jsonPath("$.points", hasSize(30)))
                .andExpect(jsonPath("$.points[0].date").value("2026-11-01"));
        mvc.perform(get(API + "/analytics/platform/school-comparison").param("from", "2026-11-01")
                        .param("to", "2026-11-30").param("limit", "10").header("Authorization", admin.bearer()))
                .andExpect(jsonPath("$.schools").isArray());
        mvc.perform(get(API + "/activity").param("limit", "5").header("Authorization", admin.bearer()))
                .andExpect(jsonPath("$.items", not(hasSize(0))));
        mvc.perform(get(API + "/analytics/platform/trends").param("from", "2024-01-01").param("to", "2026-01-01")
                        .header("Authorization", admin.bearer()))
                .andExpect(status().isUnprocessableContent());
    }

    // ---- Assistant ----

    @Test
    void chatWithoutAnApiKeyIsUnavailableNotBroken() throws Exception {
        mvc.perform(post(API + "/chat").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"messages\":[{\"role\":\"user\",\"text\":\"Are classes free?\"}]}"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
    }

    // ---- Public website ----

    private static final String ENQUIRY = """
            {"schoolName":"Test Public School","principalName":"R. Kumar","phone":"9876543210","email":"p@example.com",
             "city":"Patna","district":"Patna","state":"Bihar","studentCount":120,"infrastructure":"Two labs","message":"Hello"}""";

    @Test
    void publicSchoolListShowsOnlyActiveSchoolsWithoutAdminDetails() throws Exception {
        mvc.perform(get(API + "/public/schools"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").exists())
                .andExpect(jsonPath("$[0].adminEmail").doesNotExist())
                .andExpect(jsonPath("$[0].adminName").doesNotExist());
    }

    @Test
    void anyoneCanSendAPartnerEnquiryButOnlySuperAdminsReviewIt() throws Exception {
        mvc.perform(post(API + "/public/partner-enquiries").contentType(MediaType.APPLICATION_JSON).content(ENQUIRY))
                .andExpect(status().isCreated());
        mvc.perform(post(API + "/public/partner-enquiries").contentType(MediaType.APPLICATION_JSON)
                        .content(ENQUIRY.replace("9876543210", "123")))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.errors.phone").exists());

        mvc.perform(get(API + "/partner-enquiries")).andExpect(status().isUnauthorized());
        Session teacher = login("teacher@asgg.in");
        mvc.perform(get(API + "/partner-enquiries").header("Authorization", teacher.bearer()))
                .andExpect(status().isForbidden());

        Session admin = login("superadmin@asgg.in");
        MvcResult list = mvc.perform(get(API + "/partner-enquiries").param("status", "NEW")
                        .header("Authorization", admin.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].schoolName").value("Test Public School"))
                .andReturn();
        String id = JsonPath.read(list.getResponse().getContentAsString(), "$[0].id");
        mvc.perform(patch(API + "/partner-enquiries/" + id).contentType(MediaType.APPLICATION_JSON)
                        .header("Authorization", admin.bearer()).content("{\"status\":\"APPROVED\"}"))
                .andExpect(status().isNoContent());
        mvc.perform(patch(API + "/partner-enquiries/" + id).contentType(MediaType.APPLICATION_JSON)
                        .header("Authorization", admin.bearer()).content("{\"status\":\"REJECTED\"}"))
                .andExpect(status().isConflict());
    }

    @Test
    void noticesAndEventsArePublicToReadButOnlyPermittedUsersPublish() throws Exception {
        String notice = "{\"title\":\"Term dates\",\"body\":\"Classes resume Monday.\",\"category\":\"ACADEMIC\"}";
        Session teacher = login("teacher@asgg.in");
        mvc.perform(post(API + "/notices").contentType(MediaType.APPLICATION_JSON)
                        .header("Authorization", teacher.bearer()).content(notice))
                .andExpect(status().isForbidden());

        Session admin = login("superadmin@asgg.in");
        mvc.perform(post(API + "/notices").contentType(MediaType.APPLICATION_JSON)
                        .header("Authorization", admin.bearer()).content(notice))
                .andExpect(status().isCreated());
        mvc.perform(get(API + "/public/notices").param("category", "ACADEMIC"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].title").value("Term dates"));

        mvc.perform(post(API + "/events").contentType(MediaType.APPLICATION_JSON)
                        .header("Authorization", admin.bearer())
                        .content("{\"title\":\"Open day\",\"description\":\"Meet the teachers\",\"startsOn\":\"2027-01-10\",\"endsOn\":\"2027-01-09\"}"))
                .andExpect(status().isUnprocessableContent());
        mvc.perform(post(API + "/events").contentType(MediaType.APPLICATION_JSON)
                        .header("Authorization", admin.bearer())
                        .content("{\"title\":\"Open day\",\"description\":\"Meet the teachers\",\"startsOn\":\"2027-01-10\"}"))
                .andExpect(status().isCreated());
        mvc.perform(get(API + "/public/events"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].title").value("Open day"));
    }

    private String firstSchoolId(Session admin, String status) throws Exception {
        return JsonPath.read(mvc.perform(get(API + "/schools").param("status", status)
                        .header("Authorization", admin.bearer())).andReturn().getResponse().getContentAsString(),
                "$.content[0].id");
    }
}
