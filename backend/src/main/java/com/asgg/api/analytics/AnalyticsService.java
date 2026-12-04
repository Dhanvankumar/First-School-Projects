package com.asgg.api.analytics;

import com.asgg.api.common.ApiException;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Platform analytics computed from real data. Metrics whose module is not built yet (attendance,
 * assignments, exams) report 0 with no previous value until those tables exist.
 */
@Service
@Transactional(readOnly = true)
public class AnalyticsService {

    static final int MAX_RANGE_DAYS = 366;

    private final JdbcClient jdbc;
    private final Clock clock;

    public AnalyticsService(JdbcClient jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    public record Metric(double value, Double previous) {
        static Metric of(double value) { return new Metric(value, null); }
    }

    public record Overview(Metric totalSchools, Metric activeSchools, Metric inactiveSchools, Metric totalStudents,
            Metric totalTeachers, Metric dailyActiveUsers, Metric attendanceRate, Metric courseCompletionRate,
            Metric videoWatchHours, Metric assignmentCompletionRate, Metric avgExamScore, Instant generatedAt) {}

    public record TrendPoint(LocalDate date, long activeUsers, double attendanceRate, double videoWatchHours,
            long assignmentsSubmitted) {}

    public record SchoolComparisonRow(String schoolId, String schoolName, long students, double attendanceRate,
            double avgExamScore, double courseCompletionRate) {}

    public Overview overview(LocalDate from, LocalDate to, UUID schoolId) {
        validate(from, to);
        long days = ChronoUnit.DAYS.between(from, to) + 1;
        LocalDate prevTo = from.minusDays(1);
        LocalDate prevFrom = prevTo.minusDays(days - 1);
        Scope scope = new Scope(schoolId);

        long total = count("SELECT COUNT(*) FROM schools s WHERE 1 = 1" + scope.school("s.id"), scope);
        long active = count("SELECT COUNT(*) FROM schools s WHERE s.status = 'ACTIVE'" + scope.school("s.id"), scope);

        return new Overview(
                Metric.of(total),
                Metric.of(active),
                Metric.of(total - active),
                new Metric(usersCreatedBy("STUDENT", to, scope), (double) usersCreatedBy("STUDENT", prevTo, scope)),
                new Metric(usersCreatedBy("TEACHER", to, scope), (double) usersCreatedBy("TEACHER", prevTo, scope)),
                new Metric(round1(activeUserDays(from, to, scope) / (double) days),
                        round1(activeUserDays(prevFrom, prevTo, scope) / (double) days)),
                Metric.of(0),
                Metric.of(courseCompletionRate(scope)),
                new Metric(round1(watchSeconds(from, to, scope) / 3600.0),
                        round1(watchSeconds(prevFrom, prevTo, scope) / 3600.0)),
                Metric.of(0),
                Metric.of(0),
                clock.instant());
    }

    public List<TrendPoint> trends(LocalDate from, LocalDate to, UUID schoolId) {
        validate(from, to);
        Scope scope = new Scope(schoolId);
        Map<LocalDate, Long> active = new HashMap<>();
        scope.bind(jdbc.sql("""
                SELECT d.active_on, COUNT(*) AS users FROM user_activity_days d JOIN users u ON u.id = d.user_id
                WHERE d.active_on BETWEEN :from AND :to %s GROUP BY d.active_on
                """.formatted(scope.school("u.school_id"))).param("from", from).param("to", to))
                .query((rs, row) -> active.put(rs.getObject("active_on", LocalDate.class), rs.getLong("users")))
                .list();

        Map<LocalDate, Long> watched = new HashMap<>();
        scope.bind(jdbc.sql("""
                SELECT e.occurred_on, COALESCE(SUM(e.watch_delta_seconds), 0) AS seconds
                FROM learning_events e JOIN users u ON u.id = e.student_id
                WHERE e.occurred_on BETWEEN :from AND :to %s GROUP BY e.occurred_on
                """.formatted(scope.school("u.school_id"))).param("from", from).param("to", to))
                .query((rs, row) -> watched.put(rs.getObject("occurred_on", LocalDate.class), rs.getLong("seconds")))
                .list();

        List<TrendPoint> points = new ArrayList<>();
        for (LocalDate day = from; !day.isAfter(to); day = day.plusDays(1)) {
            points.add(new TrendPoint(day, active.getOrDefault(day, 0L), 0,
                    round1(watched.getOrDefault(day, 0L) / 3600.0), 0));
        }
        return points;
    }

    public List<SchoolComparisonRow> schoolComparison(LocalDate from, LocalDate to, int limit) {
        validate(from, to);
        return jdbc.sql("""
                SELECT s.id, s.name,
                  (SELECT COUNT(*) FROM users u WHERE u.school_id = s.id AND u.role = 'STUDENT') AS students,
                  (SELECT COUNT(*) FROM lesson_progress p JOIN users u ON u.id = p.student_id
                     WHERE u.school_id = s.id AND p.completed_at IS NOT NULL) AS completed,
                  (SELECT COUNT(*) FROM course_enrollments e JOIN lessons l ON l.course_id = e.course_id
                     JOIN users u ON u.id = e.student_id WHERE u.school_id = s.id) AS possible
                FROM schools s WHERE s.status = 'ACTIVE'
                """)
                .query((rs, row) -> new SchoolComparisonRow(rs.getString("id"), rs.getString("name"),
                        rs.getLong("students"), 0, 0, percent(rs.getLong("completed"), rs.getLong("possible"))))
                .list().stream()
                .sorted((a, b) -> a.courseCompletionRate() != b.courseCompletionRate()
                        ? Double.compare(b.courseCompletionRate(), a.courseCompletionRate())
                        : Long.compare(b.students(), a.students()))
                .limit(Math.clamp(limit, 1, 50))
                .toList();
    }

    private long usersCreatedBy(String role, LocalDate day, Scope scope) {
        OffsetDateTime end = day.plusDays(1).atStartOfDay().atOffset(ZoneOffset.UTC);
        return scope.bind(jdbc.sql("""
                SELECT COUNT(*) FROM users u WHERE u.role = :role AND u.created_at < :end %s
                """.formatted(scope.school("u.school_id"))).param("role", role).param("end", end))
                .query(Long.class).single();
    }

    private long activeUserDays(LocalDate from, LocalDate to, Scope scope) {
        return scope.bind(jdbc.sql("""
                SELECT COUNT(*) FROM user_activity_days d JOIN users u ON u.id = d.user_id
                WHERE d.active_on BETWEEN :from AND :to %s
                """.formatted(scope.school("u.school_id"))).param("from", from).param("to", to))
                .query(Long.class).single();
    }

    private long watchSeconds(LocalDate from, LocalDate to, Scope scope) {
        return scope.bind(jdbc.sql("""
                SELECT COALESCE(SUM(e.watch_delta_seconds), 0) FROM learning_events e JOIN users u ON u.id = e.student_id
                WHERE e.occurred_on BETWEEN :from AND :to %s
                """.formatted(scope.school("u.school_id"))).param("from", from).param("to", to))
                .query(Long.class).single();
    }

    /** Completed lessons as a share of all lessons in the courses students are enrolled in. */
    private double courseCompletionRate(Scope scope) {
        long completed = scope.bind(jdbc.sql("""
                SELECT COUNT(*) FROM lesson_progress p JOIN users u ON u.id = p.student_id
                WHERE p.completed_at IS NOT NULL %s
                """.formatted(scope.school("u.school_id")))).query(Long.class).single();
        long possible = scope.bind(jdbc.sql("""
                SELECT COUNT(*) FROM course_enrollments e JOIN lessons l ON l.course_id = e.course_id
                JOIN users u ON u.id = e.student_id WHERE 1 = 1 %s
                """.formatted(scope.school("u.school_id")))).query(Long.class).single();
        return percent(completed, possible);
    }

    private long count(String sql, Scope scope) {
        return scope.bind(jdbc.sql(sql)).query(Long.class).single();
    }

    static void validate(LocalDate from, LocalDate to) {
        if (from == null || to == null) throw ApiException.invalid("Choose a date range.");
        if (to.isBefore(from)) throw ApiException.invalidField("to", "The end date must be on or after the start date");
        if (ChronoUnit.DAYS.between(from, to) >= MAX_RANGE_DAYS) {
            throw ApiException.invalidField("from", "Choose a range of one year or less");
        }
    }

    private static double percent(long part, long whole) {
        return whole == 0 ? 0 : round1(part * 100.0 / whole);
    }

    private static double round1(double value) {
        return Math.round(value * 10) / 10.0;
    }

    /** Optional "one school" filter. Built into SQL only when set, so no NULL-typed parameters. */
    private record Scope(UUID schoolId) {
        String school(String column) {
            return schoolId == null ? "" : " AND " + column + " = :schoolId";
        }

        JdbcClient.StatementSpec bind(JdbcClient.StatementSpec spec) {
            return schoolId == null ? spec : spec.param("schoolId", schoolId);
        }
    }
}
