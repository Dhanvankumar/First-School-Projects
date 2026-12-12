package com.asgg.api.academics;

import com.asgg.api.common.ApiException;
import com.asgg.api.security.CurrentUser;
import com.asgg.api.user.Role;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** What a student sees about themselves, and what a parent sees about their linked children. */
@RestController
@RequestMapping("/me")
public class MeController {

    private final JdbcClient jdbc;
    private final Clock clock;

    public MeController(JdbcClient jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    public record Child(String id, String fullName, String className) {}

    public record StudentInfo(String id, String name, String classId, String className, String schoolName) {}

    public record SubjectLine(String subjectName, String teacherName) {}

    public record Day(LocalDate date, String status) {}

    public record AttendanceSummary(int present, int absent, int late, int total, int percentage, List<Day> recent) {}

    public record Result(String examName, String subjectName, LocalDate examDate, double marks, int maxMarks) {}

    public record Overview(StudentInfo student, List<SubjectLine> subjects, List<AcademicsController.TimetableEntry> timetable,
            List<AcademicsController.AssignmentItem> assignments, AttendanceSummary attendance, List<Result> results,
            List<AcademicsController.ExamItem> upcomingExams) {}

    @GetMapping("/children")
    @Transactional(readOnly = true)
    public List<Child> children(@AuthenticationPrincipal Jwt jwt) {
        CurrentUser user = CurrentUser.from(jwt);
        if (user.role() != Role.PARENT) throw ApiException.forbidden("Only parents have linked children.");
        return jdbc.sql("""
                SELECT s.id, s.full_name, c.name || ' - ' || c.section FROM guardian_links g
                JOIN users s ON s.id = g.student_id LEFT JOIN school_classes c ON c.id = s.class_id
                WHERE g.parent_id = :p ORDER BY s.full_name
                """).param("p", user.id())
                .query((rs, i) -> new Child(rs.getString(1), rs.getString(2), rs.getString(3))).list();
    }

    @GetMapping("/overview")
    @Transactional(readOnly = true)
    public Overview overview(@RequestParam(required = false) UUID studentId, @AuthenticationPrincipal Jwt jwt) {
        CurrentUser user = CurrentUser.from(jwt);
        UUID student;
        if (user.role() == Role.STUDENT) {
            student = user.id();
        } else if (user.role() == Role.PARENT) {
            if (studentId == null) throw ApiException.invalidField("studentId", "Choose a child");
            Long linked = jdbc.sql("SELECT count(*) FROM guardian_links WHERE parent_id = :p AND student_id = :s")
                    .param("p", user.id()).param("s", studentId).query(Long.class).single();
            // An unlinked id is indistinguishable from a missing one.
            if (linked == 0) throw ApiException.notFound("Student not found.");
            student = studentId;
        } else {
            throw ApiException.forbidden("This view is for students and parents.");
        }

        Map<String, Object> row = jdbc.sql("""
                SELECT u.full_name, u.class_id, c.name || ' - ' || c.section AS class_name, s.name AS school_name
                FROM users u LEFT JOIN school_classes c ON c.id = u.class_id LEFT JOIN schools s ON s.id = u.school_id
                WHERE u.id = :id
                """).param("id", student).query().listOfRows().stream().findFirst()
                .orElseThrow(() -> ApiException.notFound("Student not found."));
        UUID classId = (UUID) row.get("class_id");
        StudentInfo info = new StudentInfo(student.toString(), (String) row.get("full_name"),
                classId == null ? null : classId.toString(), (String) row.get("class_name"), (String) row.get("school_name"));

        List<SubjectLine> subjects = List.of();
        List<AcademicsController.TimetableEntry> timetable = List.of();
        List<AcademicsController.AssignmentItem> assignments = List.of();
        List<AcademicsController.ExamItem> upcoming = List.of();
        if (classId != null) {
            subjects = jdbc.sql("""
                    SELECT s.name, u.full_name FROM class_subjects cs JOIN subjects s ON s.id = cs.subject_id
                    LEFT JOIN users u ON u.id = cs.teacher_id WHERE cs.class_id = :c ORDER BY s.name
                    """).param("c", classId).query((rs, i) -> new SubjectLine(rs.getString(1), rs.getString(2))).list();
            timetable = AcademicsController.timetable(jdbc, classId);
            assignments = jdbc.sql(AcademicsController.ASSIGNMENT_SELECT
                    + " WHERE a.class_id = :c AND a.due_on >= :from ORDER BY a.due_on LIMIT 100")
                    .param("c", classId).param("from", LocalDate.now(clock).minusDays(30))
                    .query((rs, i) -> AcademicsController.assignment(rs)).list();
            upcoming = jdbc.sql("""
                    SELECT e.id, e.class_id, c.name || ' - ' || c.section, s.name, e.name, e.exam_date, e.max_marks
                    FROM exams e JOIN school_classes c ON c.id = e.class_id LEFT JOIN subjects s ON s.id = e.subject_id
                    WHERE e.class_id = :c AND e.exam_date >= :today ORDER BY e.exam_date LIMIT 50
                    """).param("c", classId).param("today", LocalDate.now(clock))
                    .query((rs, i) -> new AcademicsController.ExamItem(rs.getString(1), rs.getString(2), rs.getString(3),
                            rs.getString(4), rs.getString(5), rs.getObject(6, LocalDate.class), rs.getInt(7))).list();
        }

        List<Day> days = jdbc.sql("SELECT on_date, status FROM attendance_records WHERE student_id = :s ORDER BY on_date DESC")
                .param("s", student).query((rs, i) -> new Day(rs.getObject(1, LocalDate.class), rs.getString(2))).list();
        int present = (int) days.stream().filter(d -> d.status().equals("PRESENT")).count();
        int late = (int) days.stream().filter(d -> d.status().equals("LATE")).count();
        int absent = days.size() - present - late;
        // A late arrival still counts as attending.
        int pct = days.isEmpty() ? 0 : Math.round((present + late) * 100f / days.size());
        AttendanceSummary attendance = new AttendanceSummary(present, absent, late, days.size(), pct,
                days.stream().limit(30).toList());

        List<Result> results = jdbc.sql("""
                SELECT e.name, s.name, e.exam_date, r.marks, e.max_marks FROM exam_results r JOIN exams e ON e.id = r.exam_id
                LEFT JOIN subjects s ON s.id = e.subject_id WHERE r.student_id = :s ORDER BY e.exam_date DESC
                """).param("s", student)
                .query((rs, i) -> new Result(rs.getString(1), rs.getString(2), rs.getObject(3, LocalDate.class), rs.getDouble(4), rs.getInt(5))).list();

        return new Overview(info, subjects, timetable, assignments, attendance, results, upcoming);
    }

    public record TeachingClass(String id, String label, List<String> subjects) {}

    @GetMapping("/teaching")
    @Transactional(readOnly = true)
    public List<TeachingClass> teaching(@AuthenticationPrincipal Jwt jwt) {
        CurrentUser user = CurrentUser.from(jwt);
        if (user.role() != Role.TEACHER) throw ApiException.forbidden("Only teachers have a teaching load.");
        List<Map<String, Object>> rows = jdbc.sql("""
                SELECT c.id, c.name || ' - ' || c.section AS label, s.name AS subject FROM class_subjects cs
                JOIN school_classes c ON c.id = cs.class_id JOIN subjects s ON s.id = cs.subject_id
                WHERE cs.teacher_id = :t ORDER BY c.name, c.section, s.name
                """).param("t", user.id()).query().listOfRows();
        var byClass = new java.util.LinkedHashMap<String, TeachingClass>();
        for (Map<String, Object> r : rows) {
            String id = r.get("id").toString();
            byClass.computeIfAbsent(id, k -> new TeachingClass(k, (String) r.get("label"), new java.util.ArrayList<>()))
                    .subjects().add((String) r.get("subject"));
        }
        return List.copyOf(byClass.values());
    }
}
