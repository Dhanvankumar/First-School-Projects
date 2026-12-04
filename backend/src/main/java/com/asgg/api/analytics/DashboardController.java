package com.asgg.api.analytics;

import com.asgg.api.config.AppProperties;
import com.asgg.api.security.CurrentUser;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** Role-specific summary cards, always scoped to the caller (their school, or their child). */
@RestController
public class DashboardController {

    private final JdbcClient jdbc;
    private final Clock clock;
    private final AppProperties properties;

    public DashboardController(JdbcClient jdbc, Clock clock, AppProperties properties) {
        this.jdbc = jdbc;
        this.clock = clock;
        this.properties = properties;
    }

    public record Card(String key, String label, double value, Double previous, String format) {}

    public record DashboardSummary(String title, String subtitle, List<Card> cards, Instant generatedAt) {}

    @GetMapping("/dashboard/summary")
    @Transactional(readOnly = true)
    public DashboardSummary summary(@AuthenticationPrincipal Jwt jwt) {
        CurrentUser user = CurrentUser.from(jwt);
        LocalDate today = LocalDate.now(clock.withZone(properties.zone()));
        String schoolName = user.schoolId() == null ? null
                : jdbc.sql("SELECT name FROM schools WHERE id = :id").param("id", user.schoolId())
                        .query(String.class).optional().orElse(null);

        List<Card> cards = switch (user.role()) {
            case SUPER_ADMIN -> List.of(
                    card("schools", "Schools", count("SELECT COUNT(*) FROM schools", null), null, "number"),
                    card("students", "Students", countRole("STUDENT", null), null, "number"),
                    card("teachers", "Teachers", countRole("TEACHER", null), null, "number"));
            case SCHOOL_ADMIN, TEACHER -> schoolCards(user.schoolId(), today);
            case STUDENT -> learnerCards(user.id(), today, null);
            case PARENT -> parentCards(user.id(), today);
        };
        String firstName = user.fullName() == null ? "" : user.fullName().split(" ")[0];
        return new DashboardSummary("Hello, " + firstName, schoolName, cards, clock.instant());
    }

    private List<Card> schoolCards(UUID schoolId, LocalDate today) {
        if (schoolId == null) return List.of();
        return List.of(
                card("students", "Students", countRole("STUDENT", schoolId), null, "number"),
                card("teachers", "Teachers", countRole("TEACHER", schoolId), null, "number"),
                card("classes", "Classes & sections",
                        count("SELECT COUNT(*) FROM school_classes WHERE school_id = :school", schoolId), null, "number"),
                card("learners", "Active learners (7 days)", activeLearners(schoolId, today.minusDays(6), today),
                        (double) activeLearners(schoolId, today.minusDays(13), today.minusDays(7)), "number"));
    }

    private List<Card> learnerCards(UUID studentId, LocalDate today, String childName) {
        String prefix = childName == null ? "" : childName + "'s ";
        long enrolled = jdbc.sql("SELECT COUNT(*) FROM course_enrollments WHERE student_id = :s")
                .param("s", studentId).query(Long.class).single();
        long possible = jdbc.sql("""
                SELECT COUNT(*) FROM course_enrollments e JOIN lessons l ON l.course_id = e.course_id
                WHERE e.student_id = :s
                """).param("s", studentId).query(Long.class).single();
        long completed = jdbc.sql("""
                SELECT COUNT(*) FROM lesson_progress WHERE student_id = :s AND completed_at IS NOT NULL
                """).param("s", studentId).query(Long.class).single();
        return List.of(
                card("courses", childName == null ? "Active courses" : prefix + "courses", enrolled, null, "number"),
                card("progress", prefix.isEmpty() ? "Overall progress" : prefix + "progress",
                        possible == 0 ? 0 : Math.round(completed * 1000.0 / possible) / 10.0, null, "percent"),
                card("watch", "Hours watched (30 days)", hoursWatched(studentId, today.minusDays(29), today),
                        hoursWatched(studentId, today.minusDays(59), today.minusDays(30)), "hours"),
                card("lessons", "Lessons completed", completed, null, "number"));
    }

    private List<Card> parentCards(UUID parentId, LocalDate today) {
        record Child(UUID id, String name) {}
        List<Child> children = jdbc.sql("""
                SELECT u.id, u.full_name FROM guardian_links g JOIN users u ON u.id = g.student_id
                WHERE g.parent_id = :p ORDER BY u.full_name
                """).param("p", parentId)
                .query((rs, row) -> new Child(rs.getObject("id", UUID.class), rs.getString("full_name"))).list();
        List<Card> cards = new ArrayList<>();
        for (Child child : children) {
            String firstName = child.name().split(" ")[0];
            learnerCards(child.id(), today, firstName).forEach(c -> cards.add(new Card(
                    child.id() + ":" + c.key(), c.label().startsWith(firstName) ? c.label() : firstName + " · " + c.label(),
                    c.value(), c.previous(), c.format())));
        }
        return cards;
    }

    private long activeLearners(UUID schoolId, LocalDate from, LocalDate to) {
        return jdbc.sql("""
                SELECT COUNT(DISTINCT e.student_id) FROM learning_events e JOIN users u ON u.id = e.student_id
                WHERE u.school_id = :school AND e.occurred_on BETWEEN :from AND :to
                """).param("school", schoolId).param("from", from).param("to", to).query(Long.class).single();
    }

    private double hoursWatched(UUID studentId, LocalDate from, LocalDate to) {
        long seconds = jdbc.sql("""
                SELECT COALESCE(SUM(watch_delta_seconds), 0) FROM learning_events
                WHERE student_id = :s AND occurred_on BETWEEN :from AND :to
                """).param("s", studentId).param("from", from).param("to", to).query(Long.class).single();
        return Math.round(seconds / 360.0) / 10.0;
    }

    private long countRole(String role, UUID schoolId) {
        String sql = "SELECT COUNT(*) FROM users WHERE role = :role" + (schoolId == null ? "" : " AND school_id = :school");
        var spec = jdbc.sql(sql).param("role", role);
        if (schoolId != null) spec = spec.param("school", schoolId);
        return spec.query(Long.class).single();
    }

    private long count(String sql, UUID schoolId) {
        var spec = jdbc.sql(sql);
        if (schoolId != null) spec = spec.param("school", schoolId);
        return spec.query(Long.class).single();
    }

    private static Card card(String key, String label, double value, Double previous, String format) {
        return new Card(key, label, value, previous, format);
    }
}
