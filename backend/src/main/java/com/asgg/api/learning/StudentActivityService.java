package com.asgg.api.learning;

import com.asgg.api.activity.ActivityService;
import com.asgg.api.common.ApiException;
import com.asgg.api.config.AppProperties;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Account-backed course progress for the signed-in student. The student always comes from the
 * access token; enrollment and lesson ownership are checked on every write.
 */
@Service
public class StudentActivityService {

    /** Upper bound for one lesson's cumulative playback position (6 hours). */
    static final long MAX_WATCHED_SECONDS = 6 * 3600;
    /** Watch updates for the same lesson within this window merge into one activity entry. */
    private static final Duration WATCH_MERGE_WINDOW = Duration.ofMinutes(30);
    private static final int RECENT_EVENTS = 8;
    private static final int WEEK_DAYS = 7;

    private final JdbcClient jdbc;
    private final Clock clock;
    private final AppProperties properties;
    private final ActivityService activity;

    public StudentActivityService(JdbcClient jdbc, Clock clock, AppProperties properties, ActivityService activity) {
        this.jdbc = jdbc;
        this.clock = clock;
        this.properties = properties;
        this.activity = activity;
    }

    public record CourseProgress(String courseId, String courseTitle, List<String> completedLessonIds,
            Map<String, Long> lessonWatchSeconds, int totalLessons, long watchTimeSeconds, Instant lastActivityAt) {}

    public record ActivityDay(LocalDate date, long minutesStudied, long watchTimeSeconds, int lessonsCompleted) {}

    public record ActivityEvent(String id, String action, String courseTitle, Instant occurredAt) {}

    /** Matches the frontend's StudentActivitySummary. */
    public record Summary(String studentName, List<CourseProgress> courses, int totalLessonsCompleted,
            long totalWatchTimeSeconds, int currentStreakDays, List<ActivityDay> weeklyActivity,
            List<ActivityEvent> recentActivity, boolean isDemoData) {}

    @Transactional(readOnly = true)
    public Summary summary(UUID studentId, String studentName) {
        LocalDate today = today();

        Map<String, CourseAccumulator> courses = new LinkedHashMap<>();
        jdbc.sql("""
                SELECT c.id, c.title FROM course_enrollments e JOIN courses c ON c.id = e.course_id
                WHERE e.student_id = :student ORDER BY e.enrolled_at, c.sort_order
                """).param("student", studentId)
                .query((rs, row) -> courses.put(rs.getString("id"), new CourseAccumulator(rs.getString("id"),
                        rs.getString("title"))))
                .list();

        jdbc.sql("""
                SELECT l.id, l.course_id FROM lessons l
                JOIN course_enrollments e ON e.course_id = l.course_id AND e.student_id = :student
                ORDER BY l.course_id, l.sort_order
                """).param("student", studentId)
                .query((rs, row) -> {
                    CourseAccumulator course = courses.get(rs.getString("course_id"));
                    if (course != null) course.lessonWatchSeconds.put(rs.getString("id"), 0L);
                    return null;
                }).list();

        jdbc.sql("""
                SELECT lesson_id, course_id, watched_seconds, completed_at, updated_at FROM lesson_progress
                WHERE student_id = :student
                """).param("student", studentId)
                .query((rs, row) -> {
                    CourseAccumulator course = courses.get(rs.getString("course_id"));
                    if (course == null) return null;
                    String lessonId = rs.getString("lesson_id");
                    long watched = rs.getLong("watched_seconds");
                    course.lessonWatchSeconds.put(lessonId, watched);
                    course.watchTimeSeconds += watched;
                    if (rs.getObject("completed_at") != null) course.completed.add(lessonId);
                    Instant updated = rs.getObject("updated_at", OffsetDateTime.class).toInstant();
                    if (course.lastActivityAt == null || updated.isAfter(course.lastActivityAt)) {
                        course.lastActivityAt = updated;
                    }
                    return null;
                }).list();

        List<CourseProgress> progress = courses.values().stream().map(CourseAccumulator::toProgress).toList();
        int totalCompleted = progress.stream().mapToInt(p -> p.completedLessonIds().size()).sum();
        long totalWatch = progress.stream().mapToLong(CourseProgress::watchTimeSeconds).sum();

        return new Summary(studentName, progress, totalCompleted, totalWatch, streak(studentId, today),
                weekly(studentId, today), recent(studentId), false);
    }

    /**
     * Records progress. {@code watchedSeconds} is the cumulative playback position, so repeating a
     * request changes nothing (idempotent). Completion is one-way.
     */
    @Transactional
    public Summary updateLessonProgress(UUID studentId, String studentName, String courseId, String lessonId,
            Boolean completed, Long watchedSeconds) {
        String lessonTitle = jdbc.sql("""
                SELECT l.title FROM lessons l
                JOIN course_enrollments e ON e.course_id = l.course_id AND e.student_id = :student
                WHERE l.id = :lesson AND l.course_id = :course
                """).param("student", studentId).param("lesson", lessonId).param("course", courseId)
                .query(String.class).optional()
                .orElseThrow(() -> ApiException.notFound("Course enrollment or lesson not found."));

        Instant now = clock.instant();
        OffsetDateTime nowUtc = OffsetDateTime.ofInstant(now, ZoneOffset.UTC);
        LocalDate today = today();

        Optional<StoredProgress> stored = jdbc.sql("""
                SELECT watched_seconds, completed_at FROM lesson_progress
                WHERE student_id = :student AND lesson_id = :lesson FOR UPDATE
                """).param("student", studentId).param("lesson", lessonId)
                .query((rs, row) -> new StoredProgress(rs.getLong("watched_seconds"),
                        rs.getObject("completed_at") != null))
                .optional();

        long previousWatched = stored.map(StoredProgress::watchedSeconds).orElse(0L);
        long watchDelta = watchedSeconds == null ? 0 : Math.max(0, watchedSeconds - previousWatched);
        boolean newCompletion = Boolean.TRUE.equals(completed) && stored.map(p -> !p.completed()).orElse(true);
        if (watchDelta == 0 && !newCompletion) return summary(studentId, studentName);

        long newWatched = previousWatched + watchDelta;
        if (stored.isEmpty()) {
            jdbc.sql("""
                    INSERT INTO lesson_progress (student_id, lesson_id, course_id, watched_seconds, completed_at, updated_at)
                    VALUES (:student, :lesson, :course, :watched, :completedAt, :now)
                    """).param("student", studentId).param("lesson", lessonId).param("course", courseId)
                    .param("watched", newWatched).param("completedAt", newCompletion ? nowUtc : null)
                    .param("now", nowUtc).update();
        } else {
            jdbc.sql("""
                    UPDATE lesson_progress SET watched_seconds = :watched, updated_at = :now,
                      completed_at = CASE WHEN :complete THEN :now ELSE completed_at END
                    WHERE student_id = :student AND lesson_id = :lesson
                    """).param("watched", newWatched).param("now", nowUtc).param("complete", newCompletion)
                    .param("student", studentId).param("lesson", lessonId).update();
        }

        if (watchDelta > 0) recordWatch(studentId, courseId, lessonId, watchDelta, nowUtc, today);
        if (newCompletion) {
            insertEvent(studentId, courseId, lessonId, "COMPLETED", 0, nowUtc, today);
            activity.record(studentId, studentName, com.asgg.api.user.Role.STUDENT, "completed lesson", lessonTitle,
                    schoolOf(studentId), null, now);
        }
        activity.markActive(studentId, today);
        return summary(studentId, studentName);
    }

    private void recordWatch(UUID studentId, String courseId, String lessonId, long delta, OffsetDateTime now,
            LocalDate today) {
        Optional<UUID> mergeInto = jdbc.sql("""
                SELECT id, lesson_id, event_type, occurred_on, occurred_at FROM learning_events
                WHERE student_id = :student ORDER BY occurred_at DESC LIMIT 1
                """).param("student", studentId)
                .query((rs, row) -> {
                    boolean sameLesson = lessonId.equals(rs.getString("lesson_id"))
                            && "WATCHED".equals(rs.getString("event_type"))
                            && today.equals(rs.getObject("occurred_on", LocalDate.class))
                            && rs.getObject("occurred_at", OffsetDateTime.class).plus(WATCH_MERGE_WINDOW).isAfter(now);
                    return sameLesson ? rs.getObject("id", UUID.class) : null;
                }).optional();

        if (mergeInto.isPresent()) {
            jdbc.sql("""
                    UPDATE learning_events SET watch_delta_seconds = watch_delta_seconds + :delta, occurred_at = :now
                    WHERE id = :id
                    """).param("delta", delta).param("now", now).param("id", mergeInto.get()).update();
        } else {
            insertEvent(studentId, courseId, lessonId, "WATCHED", delta, now, today);
        }
    }

    private void insertEvent(UUID studentId, String courseId, String lessonId, String type, long delta,
            OffsetDateTime at, LocalDate day) {
        jdbc.sql("""
                INSERT INTO learning_events (id, student_id, course_id, lesson_id, event_type, watch_delta_seconds,
                  occurred_at, occurred_on)
                VALUES (:id, :student, :course, :lesson, :type, :delta, :at, :day)
                """).param("id", UUID.randomUUID()).param("student", studentId).param("course", courseId)
                .param("lesson", lessonId).param("type", type).param("delta", delta).param("at", at)
                .param("day", day).update();
    }

    private UUID schoolOf(UUID studentId) {
        return jdbc.sql("SELECT school_id FROM users WHERE id = :id").param("id", studentId)
                .query((rs, row) -> rs.getObject("school_id", UUID.class)).optional().orElse(null);
    }

    /** Consecutive days with learning activity, ending today (or yesterday, if today has none yet). */
    private int streak(UUID studentId, LocalDate today) {
        Set<LocalDate> days = new HashSet<>(jdbc.sql("""
                SELECT DISTINCT occurred_on FROM learning_events WHERE student_id = :student AND occurred_on >= :from
                """).param("student", studentId).param("from", today.minusDays(366))
                .query((rs, row) -> rs.getObject("occurred_on", LocalDate.class)).list());
        LocalDate day = days.contains(today) ? today : today.minusDays(1);
        int streak = 0;
        while (days.contains(day)) {
            streak++;
            day = day.minusDays(1);
        }
        return streak;
    }

    private List<ActivityDay> weekly(UUID studentId, LocalDate today) {
        LocalDate from = today.minusDays(WEEK_DAYS - 1);
        Map<LocalDate, long[]> totals = new HashMap<>();
        jdbc.sql("""
                SELECT occurred_on, COALESCE(SUM(watch_delta_seconds), 0) AS watched,
                  SUM(CASE WHEN event_type = 'COMPLETED' THEN 1 ELSE 0 END) AS completed
                FROM learning_events WHERE student_id = :student AND occurred_on >= :from
                GROUP BY occurred_on
                """).param("student", studentId).param("from", from)
                .query((rs, row) -> totals.put(rs.getObject("occurred_on", LocalDate.class),
                        new long[] {rs.getLong("watched"), rs.getLong("completed")}))
                .list();

        List<ActivityDay> days = new ArrayList<>(WEEK_DAYS);
        for (LocalDate day = from; !day.isAfter(today); day = day.plusDays(1)) {
            long[] t = totals.getOrDefault(day, new long[2]);
            days.add(new ActivityDay(day, t[0] / 60, t[0], (int) t[1]));
        }
        return days;
    }

    private List<ActivityEvent> recent(UUID studentId) {
        return jdbc.sql("""
                SELECT e.id, e.event_type, l.title AS lesson_title, c.title AS course_title, e.occurred_at
                FROM learning_events e
                JOIN lessons l ON l.id = e.lesson_id
                JOIN courses c ON c.id = e.course_id
                WHERE e.student_id = :student
                ORDER BY e.occurred_at DESC LIMIT :limit
                """).param("student", studentId).param("limit", RECENT_EVENTS)
                .query((rs, row) -> new ActivityEvent(rs.getString("id"),
                        ("COMPLETED".equals(rs.getString("event_type")) ? "Completed " : "Watched ")
                                + rs.getString("lesson_title"),
                        rs.getString("course_title"), rs.getObject("occurred_at", OffsetDateTime.class).toInstant()))
                .list();
    }

    private LocalDate today() {
        return LocalDate.now(clock.withZone(properties.zone()));
    }

    private record StoredProgress(long watchedSeconds, boolean completed) {}

    private static final class CourseAccumulator {
        final String courseId;
        final String title;
        final Map<String, Long> lessonWatchSeconds = new LinkedHashMap<>();
        final List<String> completed = new ArrayList<>();
        long watchTimeSeconds;
        Instant lastActivityAt;

        CourseAccumulator(String courseId, String title) {
            this.courseId = courseId;
            this.title = title;
        }

        CourseProgress toProgress() {
            return new CourseProgress(courseId, title, List.copyOf(completed), Map.copyOf(lessonWatchSeconds),
                    lessonWatchSeconds.size(), watchTimeSeconds, lastActivityAt);
        }
    }
}
