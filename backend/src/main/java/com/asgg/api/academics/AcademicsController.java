package com.asgg.api.academics;

import com.asgg.api.activity.ActivityService;
import com.asgg.api.common.ApiException;
import com.asgg.api.security.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Subjects, timetable, attendance, assignments/homework and exams for school staff. */
@RestController
@RequestMapping("/academics")
public class AcademicsController {

    private final JdbcClient jdbc;
    private final Access access;
    private final ActivityService activity;
    private final Clock clock;

    public AcademicsController(JdbcClient jdbc, Access access, ActivityService activity, Clock clock) {
        this.jdbc = jdbc;
        this.access = access;
        this.activity = activity;
        this.clock = clock;
    }

    private OffsetDateTime now() {
        return OffsetDateTime.ofInstant(clock.instant(), ZoneOffset.UTC);
    }

    // ---- Classes the caller can work with ----

    public record ClassItem(String id, String name, String section, String label, long studentCount) {}

    @GetMapping("/classes")
    @PreAuthorize("hasAnyAuthority('attendance:read','assignment:read','exam:read')")
    @Transactional(readOnly = true)
    public List<ClassItem> classes(@RequestParam(required = false) UUID schoolId, @AuthenticationPrincipal Jwt jwt) {
        CurrentUser user = CurrentUser.from(jwt);
        UUID school = access.school(user, schoolId);
        boolean teacher = user.role() == com.asgg.api.user.Role.TEACHER;
        return jdbc.sql("""
                SELECT c.id, c.name, c.section,
                       (SELECT count(*) FROM users u WHERE u.class_id = c.id AND u.role = 'STUDENT') AS students
                FROM school_classes c
                WHERE c.school_id = :school
                %s
                ORDER BY c.name, c.section
                """.formatted(teacher ? "AND EXISTS (SELECT 1 FROM class_subjects cs WHERE cs.class_id = c.id AND cs.teacher_id = :me)" : ""))
                .param("school", school)
                .params(teacher ? Map.of("me", user.id()) : Map.of())
                .query((rs, i) -> new ClassItem(rs.getString("id"), rs.getString("name"), rs.getString("section"),
                        rs.getString("name") + " - " + rs.getString("section"), rs.getLong("students")))
                .list();
    }

    // ---- Subjects ----

    public record Subject(String id, String name) {}

    public record SubjectRequest(@NotBlank(message = "Enter a subject name") @Size(min = 2, max = 60, message = "Subject name must be 2–60 characters") String name,
            UUID schoolId) {}

    @GetMapping("/subjects")
    @PreAuthorize("hasAnyAuthority('attendance:read','assignment:read','exam:read')")
    @Transactional(readOnly = true)
    public List<Subject> subjects(@RequestParam(required = false) UUID schoolId, @AuthenticationPrincipal Jwt jwt) {
        UUID school = access.school(CurrentUser.from(jwt), schoolId);
        return jdbc.sql("SELECT id, name FROM subjects WHERE school_id = :s ORDER BY name").param("s", school)
                .query((rs, i) -> new Subject(rs.getString("id"), rs.getString("name"))).list();
    }

    @PostMapping("/subjects")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('class:write')")
    @Transactional
    public Subject createSubject(@Valid @RequestBody SubjectRequest request, @AuthenticationPrincipal Jwt jwt) {
        CurrentUser user = CurrentUser.from(jwt);
        UUID school = access.school(user, request.schoolId());
        String name = request.name().trim();
        String key = name.toLowerCase(Locale.ROOT);
        if (jdbc.sql("SELECT count(*) FROM subjects WHERE school_id = :s AND name_key = :k").param("s", school).param("k", key)
                .query(Long.class).single() > 0) {
            throw ApiException.invalidField("name", "This subject already exists");
        }
        UUID id = UUID.randomUUID();
        jdbc.sql("INSERT INTO subjects (id, school_id, name, name_key) VALUES (:id, :s, :n, :k)")
                .param("id", id).param("s", school).param("n", name).param("k", key).update();
        activity.record(user, "added subject", name, school, null);
        return new Subject(id.toString(), name);
    }

    // ---- Which subjects a class studies, and who teaches them ----

    public record ClassSubject(String subjectId, String subjectName, String teacherId, String teacherName) {}

    public record ClassSubjectRequest(@NotNull(message = "Choose a subject") UUID subjectId, UUID teacherId) {}

    @GetMapping("/classes/{classId}/subjects")
    @PreAuthorize("hasAnyAuthority('attendance:read','assignment:read','exam:read')")
    @Transactional(readOnly = true)
    public List<ClassSubject> classSubjects(@PathVariable UUID classId, @AuthenticationPrincipal Jwt jwt) {
        access.classSchool(CurrentUser.from(jwt), classId);
        return jdbc.sql("""
                SELECT cs.subject_id, s.name, cs.teacher_id, u.full_name
                FROM class_subjects cs JOIN subjects s ON s.id = cs.subject_id LEFT JOIN users u ON u.id = cs.teacher_id
                WHERE cs.class_id = :c ORDER BY s.name
                """).param("c", classId)
                .query((rs, i) -> new ClassSubject(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4))).list();
    }

    @PutMapping("/classes/{classId}/subjects")
    @PreAuthorize("hasAuthority('class:write')")
    @Transactional
    public void assignSubject(@PathVariable UUID classId, @Valid @RequestBody ClassSubjectRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        CurrentUser user = CurrentUser.from(jwt);
        UUID school = access.classSchool(user, classId);
        access.requireSubjectInSchool(request.subjectId(), school);
        access.requireTeacherInSchool(request.teacherId(), school);
        int updated = jdbc.sql("UPDATE class_subjects SET teacher_id = :t WHERE class_id = :c AND subject_id = :s")
                .param("t", request.teacherId()).param("c", classId).param("s", request.subjectId()).update();
        if (updated == 0) {
            jdbc.sql("INSERT INTO class_subjects (id, class_id, subject_id, teacher_id) VALUES (:id, :c, :s, :t)")
                    .param("id", UUID.randomUUID()).param("c", classId).param("s", request.subjectId())
                    .param("t", request.teacherId()).update();
        }
        activity.record(user, "assigned subject to class", classId.toString(), school, null);
    }

    @DeleteMapping("/classes/{classId}/subjects/{subjectId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAuthority('class:write')")
    @Transactional
    public void unassignSubject(@PathVariable UUID classId, @PathVariable UUID subjectId, @AuthenticationPrincipal Jwt jwt) {
        access.classSchool(CurrentUser.from(jwt), classId);
        jdbc.sql("DELETE FROM class_subjects WHERE class_id = :c AND subject_id = :s").param("c", classId).param("s", subjectId).update();
    }

    // ---- Timetable ----

    public record TimetableEntry(String id, int weekday, int period, String startsAt, String endsAt, String subjectId,
            String subjectName, String teacherName) {}

    public record TimetableRequest(@Min(value = 1, message = "Choose a weekday") @Max(value = 7, message = "Choose a weekday") int weekday,
            @Min(value = 1, message = "Period must be 1–12") @Max(value = 12, message = "Period must be 1–12") int period,
            @NotNull(message = "Choose a subject") UUID subjectId, UUID teacherId,
            @NotBlank(message = "Enter a start time") String startsAt, @NotBlank(message = "Enter an end time") String endsAt) {}

    static List<TimetableEntry> timetable(JdbcClient jdbc, UUID classId) {
        return jdbc.sql("""
                SELECT t.id, t.weekday, t.period, t.starts_at, t.ends_at, t.subject_id, s.name, u.full_name
                FROM timetable_entries t JOIN subjects s ON s.id = t.subject_id LEFT JOIN users u ON u.id = t.teacher_id
                WHERE t.class_id = :c ORDER BY t.weekday, t.period
                """).param("c", classId)
                .query((rs, i) -> new TimetableEntry(rs.getString(1), rs.getInt(2), rs.getInt(3),
                        rs.getObject(4, LocalTime.class).toString(), rs.getObject(5, LocalTime.class).toString(),
                        rs.getString(6), rs.getString(7), rs.getString(8))).list();
    }

    @GetMapping("/classes/{classId}/timetable")
    @PreAuthorize("hasAnyAuthority('attendance:read','assignment:read','exam:read')")
    @Transactional(readOnly = true)
    public List<TimetableEntry> timetableOf(@PathVariable UUID classId, @AuthenticationPrincipal Jwt jwt) {
        access.classSchool(CurrentUser.from(jwt), classId);
        return timetable(jdbc, classId);
    }

    @PostMapping("/classes/{classId}/timetable")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('class:write')")
    @Transactional
    public void setPeriod(@PathVariable UUID classId, @Valid @RequestBody TimetableRequest r, @AuthenticationPrincipal Jwt jwt) {
        CurrentUser user = CurrentUser.from(jwt);
        UUID school = access.classSchool(user, classId);
        access.requireSubjectInSchool(r.subjectId(), school);
        access.requireTeacherInSchool(r.teacherId(), school);
        LocalTime from, to;
        try {
            from = LocalTime.parse(r.startsAt());
            to = LocalTime.parse(r.endsAt());
        } catch (java.time.format.DateTimeParseException e) {
            throw ApiException.invalidField("startsAt", "Use the HH:MM time format");
        }
        if (!to.isAfter(from)) throw ApiException.invalidField("endsAt", "The end time must be after the start time");
        // One slot per class, weekday and period: setting it again replaces the previous entry.
        jdbc.sql("DELETE FROM timetable_entries WHERE class_id = :c AND weekday = :w AND period = :p")
                .param("c", classId).param("w", r.weekday()).param("p", r.period()).update();
        jdbc.sql("""
                INSERT INTO timetable_entries (id, class_id, subject_id, teacher_id, weekday, period, starts_at, ends_at)
                VALUES (:id, :c, :s, :t, :w, :p, :from, :to)
                """).param("id", UUID.randomUUID()).param("c", classId).param("s", r.subjectId()).param("t", r.teacherId())
                .param("w", r.weekday()).param("p", r.period()).param("from", from).param("to", to).update();
        activity.record(user, "updated timetable", classId.toString(), school, null);
    }

    @DeleteMapping("/classes/{classId}/timetable/{entryId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAuthority('class:write')")
    @Transactional
    public void removePeriod(@PathVariable UUID classId, @PathVariable UUID entryId, @AuthenticationPrincipal Jwt jwt) {
        access.classSchool(CurrentUser.from(jwt), classId);
        jdbc.sql("DELETE FROM timetable_entries WHERE id = :id AND class_id = :c").param("id", entryId).param("c", classId).update();
    }

    // ---- Attendance ----

    static final Set<String> STATUSES = Set.of("PRESENT", "ABSENT", "LATE");

    public record AttendanceRow(String studentId, String studentName, String status) {}

    public record AttendanceMark(@NotNull UUID studentId, @NotBlank String status) {}

    public record AttendanceRequest(@NotNull(message = "Choose a date") LocalDate date, @NotNull @Size(min = 1, max = 200) List<@Valid AttendanceMark> records) {}

    @GetMapping("/classes/{classId}/attendance")
    @PreAuthorize("hasAuthority('attendance:read')")
    @Transactional(readOnly = true)
    public List<AttendanceRow> attendance(@PathVariable UUID classId, @RequestParam LocalDate date, @AuthenticationPrincipal Jwt jwt) {
        access.classForStaff(CurrentUser.from(jwt), classId);
        return jdbc.sql("""
                SELECT u.id, u.full_name, a.status FROM users u
                LEFT JOIN attendance_records a ON a.student_id = u.id AND a.on_date = :d
                WHERE u.class_id = :c AND u.role = 'STUDENT' AND u.enabled = true ORDER BY u.full_name
                """).param("d", date).param("c", classId)
                .query((rs, i) -> new AttendanceRow(rs.getString(1), rs.getString(2), rs.getString(3))).list();
    }

    @PutMapping("/classes/{classId}/attendance")
    @PreAuthorize("hasAuthority('attendance:write')")
    @Transactional
    public void markAttendance(@PathVariable UUID classId, @Valid @RequestBody AttendanceRequest request, @AuthenticationPrincipal Jwt jwt) {
        CurrentUser user = CurrentUser.from(jwt);
        UUID school = access.classForStaff(user, classId);
        if (request.date().isAfter(LocalDate.now(clock))) throw ApiException.invalidField("date", "Attendance cannot be marked for a future date");
        List<UUID> roster = jdbc.sql("SELECT id FROM users WHERE class_id = :c AND role = 'STUDENT'").param("c", classId).query(UUID.class).list();
        for (AttendanceMark m : request.records()) {
            if (!STATUSES.contains(m.status())) throw ApiException.invalid("Status must be PRESENT, ABSENT or LATE");
            if (!roster.contains(m.studentId())) throw ApiException.invalid("A student is not in this class");
            jdbc.sql("DELETE FROM attendance_records WHERE student_id = :s AND on_date = :d").param("s", m.studentId()).param("d", request.date()).update();
            jdbc.sql("INSERT INTO attendance_records (id, class_id, student_id, on_date, status, marked_by) VALUES (:id, :c, :s, :d, :st, :by)")
                    .param("id", UUID.randomUUID()).param("c", classId).param("s", m.studentId()).param("d", request.date())
                    .param("st", m.status()).param("by", user.id()).update();
        }
        activity.record(user, "marked attendance", request.date().toString(), school, request.records().size() + " students");
    }

    // ---- Assignments and homework ----

    public record AssignmentItem(String id, String classId, String className, String subjectName, String kind, String title,
            String description, LocalDate dueOn, String createdByName) {}

    public record AssignmentRequest(@NotNull(message = "Choose a class") UUID classId, UUID subjectId,
            @NotBlank(message = "Choose a type") String kind,
            @NotBlank(message = "Enter a title") @Size(min = 3, max = 160, message = "Title must be 3–160 characters") String title,
            @Size(max = 2000, message = "Description is too long") String description,
            @NotNull(message = "Choose a due date") LocalDate dueOn) {}

    static final String ASSIGNMENT_SELECT = """
            SELECT a.id, a.class_id, c.name || ' - ' || c.section AS class_name, s.name AS subject_name, a.kind, a.title,
                   a.description, a.due_on, a.created_by_name
            FROM assignments a JOIN school_classes c ON c.id = a.class_id LEFT JOIN subjects s ON s.id = a.subject_id
            """;

    static AssignmentItem assignment(ResultSet rs) throws SQLException {
        return new AssignmentItem(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4), rs.getString(5),
                rs.getString(6), rs.getString(7), rs.getObject(8, LocalDate.class), rs.getString(9));
    }

    @GetMapping("/assignments")
    @PreAuthorize("hasAuthority('assignment:read')")
    @Transactional(readOnly = true)
    public List<AssignmentItem> assignments(@RequestParam(required = false) UUID classId, @RequestParam(required = false) UUID schoolId,
            @AuthenticationPrincipal Jwt jwt) {
        CurrentUser user = CurrentUser.from(jwt);
        Map<String, Object> p = new HashMap<>();
        String where;
        if (classId != null) {
            access.classForStaff(user, classId);
            where = " WHERE a.class_id = :c";
            p.put("c", classId);
        } else {
            where = " WHERE a.school_id = :s";
            p.put("s", access.school(user, schoolId));
            if (user.role() == com.asgg.api.user.Role.TEACHER) {
                where += " AND a.class_id IN (SELECT class_id FROM class_subjects WHERE teacher_id = :t)";
                p.put("t", user.id());
            }
        }
        return jdbc.sql(ASSIGNMENT_SELECT + where + " ORDER BY a.due_on DESC, a.created_at DESC LIMIT 200").params(p)
                .query((rs, i) -> assignment(rs)).list();
    }

    @PostMapping("/assignments")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('assignment:write')")
    @Transactional
    public void createAssignment(@Valid @RequestBody AssignmentRequest r, @AuthenticationPrincipal Jwt jwt) {
        CurrentUser user = CurrentUser.from(jwt);
        UUID school = access.classForStaff(user, r.classId());
        if (!Set.of("ASSIGNMENT", "HOMEWORK").contains(r.kind())) throw ApiException.invalidField("kind", "Choose assignment or homework");
        access.requireSubjectInSchool(r.subjectId(), school);
        jdbc.sql("""
                INSERT INTO assignments (id, school_id, class_id, subject_id, kind, title, description, due_on, created_by, created_by_name, created_at)
                VALUES (:id, :school, :c, :sub, :kind, :title, :d, :due, :by, :byName, :at)
                """).param("id", UUID.randomUUID()).param("school", school).param("c", r.classId()).param("sub", r.subjectId())
                .param("kind", r.kind()).param("title", r.title().trim())
                .param("d", r.description() == null || r.description().isBlank() ? null : r.description().trim())
                .param("due", r.dueOn()).param("by", user.id()).param("byName", user.fullName()).param("at", now()).update();
        activity.record(user, "posted " + r.kind().toLowerCase(Locale.ROOT), r.title().trim(), school, null);
    }

    @DeleteMapping("/assignments/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAuthority('assignment:write')")
    @Transactional
    public void deleteAssignment(@PathVariable UUID id, @AuthenticationPrincipal Jwt jwt) {
        CurrentUser user = CurrentUser.from(jwt);
        Map<String, Object> row = jdbc.sql("SELECT class_id, created_by FROM assignments WHERE id = :id").param("id", id)
                .query().listOfRows().stream().findFirst().orElseThrow(() -> ApiException.notFound("Assignment not found."));
        UUID classId = (UUID) row.get("class_id");
        access.classSchool(user, classId);
        if (user.role() == com.asgg.api.user.Role.TEACHER && !user.id().equals(row.get("created_by"))) {
            throw ApiException.forbidden("You can only remove your own assignments.");
        }
        jdbc.sql("DELETE FROM assignments WHERE id = :id").param("id", id).update();
    }

    // ---- Exams and marks ----

    public record ExamItem(String id, String classId, String className, String subjectName, String name, LocalDate examDate, int maxMarks) {}

    public record ExamRequest(@NotNull(message = "Choose a class") UUID classId, UUID subjectId,
            @NotBlank(message = "Enter an exam name") @Size(min = 3, max = 120, message = "Name must be 3–120 characters") String name,
            @NotNull(message = "Choose a date") LocalDate examDate,
            @Min(value = 1, message = "Maximum marks must be at least 1") @Max(value = 1000, message = "Maximum marks cannot exceed 1000") int maxMarks) {}

    public record ResultRow(String studentId, String studentName, Double marks) {}

    public record ResultMark(@NotNull UUID studentId, Double marks) {}

    public record ResultsRequest(@NotNull @Size(min = 1, max = 200) List<@Valid ResultMark> results) {}

    @GetMapping("/exams")
    @PreAuthorize("hasAuthority('exam:read')")
    @Transactional(readOnly = true)
    public List<ExamItem> exams(@RequestParam(required = false) UUID classId, @RequestParam(required = false) UUID schoolId, @AuthenticationPrincipal Jwt jwt) {
        CurrentUser user = CurrentUser.from(jwt);
        Map<String, Object> p = new HashMap<>();
        String where;
        if (classId != null) {
            access.classForStaff(user, classId);
            where = " WHERE e.class_id = :c";
            p.put("c", classId);
        } else {
            where = " WHERE e.school_id = :s";
            p.put("s", access.school(user, schoolId));
            if (user.role() == com.asgg.api.user.Role.TEACHER) {
                where += " AND e.class_id IN (SELECT class_id FROM class_subjects WHERE teacher_id = :t)";
                p.put("t", user.id());
            }
        }
        return jdbc.sql("""
                SELECT e.id, e.class_id, c.name || ' - ' || c.section, s.name, e.name, e.exam_date, e.max_marks
                FROM exams e JOIN school_classes c ON c.id = e.class_id LEFT JOIN subjects s ON s.id = e.subject_id
                """ + where + " ORDER BY e.exam_date DESC LIMIT 200").params(p)
                .query((rs, i) -> new ExamItem(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4),
                        rs.getString(5), rs.getObject(6, LocalDate.class), rs.getInt(7))).list();
    }

    @PostMapping("/exams")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('exam:write')")
    @Transactional
    public void createExam(@Valid @RequestBody ExamRequest r, @AuthenticationPrincipal Jwt jwt) {
        CurrentUser user = CurrentUser.from(jwt);
        UUID school = access.classForStaff(user, r.classId());
        access.requireSubjectInSchool(r.subjectId(), school);
        jdbc.sql("INSERT INTO exams (id, school_id, class_id, subject_id, name, exam_date, max_marks, created_at) VALUES (:id, :s, :c, :sub, :n, :d, :m, :at)")
                .param("id", UUID.randomUUID()).param("s", school).param("c", r.classId()).param("sub", r.subjectId())
                .param("n", r.name().trim()).param("d", r.examDate()).param("m", r.maxMarks()).param("at", now()).update();
        activity.record(user, "scheduled exam", r.name().trim(), school, null);
    }

    private Map<String, Object> examOf(UUID examId, CurrentUser user) {
        Map<String, Object> exam = jdbc.sql("SELECT class_id, max_marks FROM exams WHERE id = :id").param("id", examId)
                .query().listOfRows().stream().findFirst().orElseThrow(() -> ApiException.notFound("Exam not found."));
        access.classForStaff(user, (UUID) exam.get("class_id"));
        return exam;
    }

    @GetMapping("/exams/{examId}/results")
    @PreAuthorize("hasAuthority('exam:read')")
    @Transactional(readOnly = true)
    public List<ResultRow> results(@PathVariable UUID examId, @AuthenticationPrincipal Jwt jwt) {
        Map<String, Object> exam = examOf(examId, CurrentUser.from(jwt));
        return jdbc.sql("""
                SELECT u.id, u.full_name, r.marks FROM users u LEFT JOIN exam_results r ON r.student_id = u.id AND r.exam_id = :e
                WHERE u.class_id = :c AND u.role = 'STUDENT' AND u.enabled = true ORDER BY u.full_name
                """).param("e", examId).param("c", exam.get("class_id"))
                .query((rs, i) -> new ResultRow(rs.getString(1), rs.getString(2), (Double) rs.getObject(3))).list();
    }

    @PutMapping("/exams/{examId}/results")
    @PreAuthorize("hasAuthority('exam:write')")
    @Transactional
    public void saveResults(@PathVariable UUID examId, @Valid @RequestBody ResultsRequest request, @AuthenticationPrincipal Jwt jwt) {
        CurrentUser user = CurrentUser.from(jwt);
        Map<String, Object> exam = examOf(examId, user);
        UUID classId = (UUID) exam.get("class_id");
        int max = ((Number) exam.get("max_marks")).intValue();
        List<UUID> roster = jdbc.sql("SELECT id FROM users WHERE class_id = :c AND role = 'STUDENT'").param("c", classId).query(UUID.class).list();
        for (ResultMark m : request.results()) {
            if (!roster.contains(m.studentId())) throw ApiException.invalid("A student is not in this class");
            if (m.marks() != null && (m.marks() < 0 || m.marks() > max)) throw ApiException.invalid("Marks must be between 0 and " + max);
            jdbc.sql("DELETE FROM exam_results WHERE exam_id = :e AND student_id = :s").param("e", examId).param("s", m.studentId()).update();
            if (m.marks() != null) {
                jdbc.sql("INSERT INTO exam_results (exam_id, student_id, marks) VALUES (:e, :s, :m)")
                        .param("e", examId).param("s", m.studentId()).param("m", m.marks()).update();
            }
        }
        activity.record(user, "entered exam marks", examId.toString(), access.classSchool(user, classId), null);
    }
}
