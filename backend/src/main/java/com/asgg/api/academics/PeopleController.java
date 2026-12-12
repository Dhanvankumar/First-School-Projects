package com.asgg.api.academics;

import com.asgg.api.activity.ActivityService;
import com.asgg.api.common.ApiException;
import com.asgg.api.security.CurrentUser;
import com.asgg.api.user.Role;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Clock;
import java.time.Instant;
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
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Students, teachers, parents (and school admins, by Super Admin) of a school. */
@RestController
@RequestMapping("/people")
public class PeopleController {

    private static final Set<String> MANAGED = Set.of("STUDENT", "TEACHER", "PARENT", "SCHOOL_ADMIN");

    private final JdbcClient jdbc;
    private final Access access;
    private final ActivityService activity;
    private final PasswordEncoder encoder;
    private final Clock clock;

    public PeopleController(JdbcClient jdbc, Access access, ActivityService activity, PasswordEncoder encoder, Clock clock) {
        this.jdbc = jdbc;
        this.access = access;
        this.activity = activity;
        this.encoder = encoder;
        this.clock = clock;
    }

    public record Person(String id, String fullName, String email, String role, String schoolId, String schoolName,
            String classId, String className, String phone, boolean enabled, Instant createdAt, List<String> children) {}

    public record CreatePerson(
            @NotBlank(message = "Enter a full name") @Size(min = 2, max = 80, message = "Name must be 2–80 characters") String fullName,
            @NotBlank(message = "Enter an email address") @Email(message = "Enter a valid email address") String email,
            @NotBlank(message = "Choose a role") String role,
            UUID schoolId, UUID classId, UUID childId,
            @Size(max = 20, message = "Phone number is too long") String phone,
            @NotBlank(message = "Set an initial password") @Size(min = 8, max = 72, message = "Password must be 8–72 characters") String password) {}

    public record UpdatePerson(@Size(min = 2, max = 80, message = "Name must be 2–80 characters") String fullName,
            @Size(max = 20, message = "Phone number is too long") String phone, UUID classId, Boolean enabled) {}

    /** Staff-facing permission for the kind of person being handled. */
    private static String permission(String role, boolean write) {
        return switch (role) {
            case "TEACHER" -> write ? "teacher:write" : "teacher:read";
            case "STUDENT", "PARENT" -> write ? "student:write" : "student:read";
            default -> "school:create"; // school admins: Super Admin only
        };
    }

    private static void requirePermission(Jwt jwt, String authority) {
        List<String> perms = jwt.getClaimAsStringList("perms");
        if (perms == null || !perms.contains(authority)) throw ApiException.forbidden("You do not have permission to do this.");
    }

    @GetMapping
    @PreAuthorize("hasAnyAuthority('student:read','teacher:read')")
    @Transactional(readOnly = true)
    public List<Person> list(@RequestParam String role, @RequestParam(required = false) UUID schoolId,
            @RequestParam(required = false) UUID classId, @RequestParam(required = false) String q,
            @AuthenticationPrincipal Jwt jwt) {
        CurrentUser user = CurrentUser.from(jwt);
        if (!MANAGED.contains(role)) throw ApiException.invalidField("role", "Choose a valid role");
        requirePermission(jwt, permission(role, false));
        Map<String, Object> p = new HashMap<>();
        StringBuilder where = new StringBuilder(" WHERE u.role = :role");
        p.put("role", role);
        // Super Admin without a school filter sees the whole network.
        if (!user.isSuperAdmin() || schoolId != null) {
            where.append(" AND u.school_id = :school");
            p.put("school", access.school(user, schoolId));
        }
        if (classId != null) {
            access.classSchool(user, classId);
            where.append(" AND u.class_id = :cls");
            p.put("cls", classId);
        }
        if (q != null && !q.isBlank()) {
            where.append(" AND (lower(u.full_name) LIKE :q OR lower(u.email) LIKE :q)");
            p.put("q", "%" + q.trim().toLowerCase(Locale.ROOT).replace("%", "").replace("_", "") + "%");
        }
        List<Person> people = jdbc.sql("""
                SELECT u.id, u.full_name, u.email, u.role, u.school_id, s.name AS school_name, u.class_id,
                       c.name || ' - ' || c.section AS class_name, u.phone, u.enabled, u.created_at
                FROM users u LEFT JOIN schools s ON s.id = u.school_id LEFT JOIN school_classes c ON c.id = u.class_id
                """ + where + " ORDER BY u.full_name LIMIT 500").params(p)
                .query((rs, i) -> new Person(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4),
                        rs.getString(5), rs.getString(6), rs.getString(7), rs.getString(8), rs.getString(9), rs.getBoolean(10),
                        rs.getObject(11, OffsetDateTime.class).toInstant(), List.of())).list();
        if (!role.equals("PARENT") || people.isEmpty()) return people;
        Map<String, List<String>> kids = new HashMap<>();
        jdbc.sql("SELECT g.parent_id, s.full_name FROM guardian_links g JOIN users s ON s.id = g.student_id ORDER BY s.full_name")
                .query((rs, i) -> Map.entry(rs.getString(1), rs.getString(2))).list()
                .forEach(e -> kids.computeIfAbsent(e.getKey(), k -> new java.util.ArrayList<>()).add(e.getValue()));
        return people.stream().map(x -> new Person(x.id(), x.fullName(), x.email(), x.role(), x.schoolId(), x.schoolName(),
                x.classId(), x.className(), x.phone(), x.enabled(), x.createdAt(), kids.getOrDefault(x.id(), List.of()))).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyAuthority('student:write','teacher:write')")
    @Transactional
    public Map<String, String> create(@Valid @RequestBody CreatePerson r, @AuthenticationPrincipal Jwt jwt) {
        CurrentUser user = CurrentUser.from(jwt);
        if (!MANAGED.contains(r.role())) throw ApiException.invalidField("role", "Choose a valid role");
        requirePermission(jwt, permission(r.role(), true));
        UUID school = access.school(user, r.schoolId());
        String email = r.email().trim().toLowerCase(Locale.ROOT);
        if (jdbc.sql("SELECT count(*) FROM users WHERE email = :e").param("e", email).query(Long.class).single() > 0) {
            throw ApiException.invalidField("email", "An account with this email already exists");
        }
        if (!r.password().matches(".*[A-Za-z].*") || !r.password().matches(".*\\d.*")) {
            throw ApiException.invalidField("password", "Use letters and at least one number");
        }
        UUID classId = null;
        if (r.role().equals("STUDENT") && r.classId() != null) {
            if (!access.classSchool(user, r.classId()).equals(school)) throw ApiException.invalidField("classId", "Choose a class of this school");
            classId = r.classId();
        }
        UUID childId = null;
        if (r.role().equals("PARENT") && r.childId() != null) {
            Long ok = jdbc.sql("SELECT count(*) FROM users WHERE id = :id AND school_id = :s AND role = 'STUDENT'")
                    .param("id", r.childId()).param("s", school).query(Long.class).single();
            if (ok == 0) throw ApiException.invalidField("childId", "Choose a student of this school");
            childId = r.childId();
        }
        UUID id = UUID.randomUUID();
        jdbc.sql("""
                INSERT INTO users (id, full_name, email, password_hash, role, school_id, class_id, phone, enabled, created_at)
                VALUES (:id, :n, :e, :h, :role, :s, :c, :p, true, :at)
                """).param("id", id).param("n", r.fullName().trim()).param("e", email).param("h", encoder.encode(r.password()))
                .param("role", r.role()).param("s", school).param("c", classId)
                .param("p", r.phone() == null || r.phone().isBlank() ? null : r.phone().trim())
                .param("at", OffsetDateTime.ofInstant(clock.instant(), ZoneOffset.UTC)).update();
        if (childId != null) {
            jdbc.sql("INSERT INTO guardian_links (parent_id, student_id) VALUES (:p, :s)").param("p", id).param("s", childId).update();
        }
        activity.record(user, "added " + r.role().toLowerCase(Locale.ROOT).replace('_', ' '), r.fullName().trim(), school, null);
        return Map.of("id", id.toString());
    }

    public record LinkChild(@jakarta.validation.constraints.NotNull(message = "Choose a student") UUID studentId) {}

    @PostMapping("/{parentId}/children")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAuthority('student:write')")
    @Transactional
    public void linkChild(@PathVariable UUID parentId, @Valid @RequestBody LinkChild r, @AuthenticationPrincipal Jwt jwt) {
        CurrentUser user = CurrentUser.from(jwt);
        UUID school = jdbc.sql("SELECT school_id FROM users WHERE id = :id AND role = 'PARENT'").param("id", parentId)
                .query(UUID.class).optional().orElseThrow(() -> ApiException.notFound("Parent not found."));
        if (!user.isSuperAdmin() && !school.equals(user.schoolId())) throw ApiException.notFound("Parent not found.");
        Long ok = jdbc.sql("SELECT count(*) FROM users WHERE id = :id AND school_id = :s AND role = 'STUDENT'")
                .param("id", r.studentId()).param("s", school).query(Long.class).single();
        if (ok == 0) throw ApiException.invalidField("studentId", "Choose a student of this school");
        jdbc.sql("INSERT INTO guardian_links (parent_id, student_id) SELECT :p, :s WHERE NOT EXISTS (SELECT 1 FROM guardian_links WHERE parent_id = :p AND student_id = :s)")
                .param("p", parentId).param("s", r.studentId()).update();
        activity.record(user, "linked child to parent", parentId.toString(), school, null);
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('student:write','teacher:write')")
    @Transactional
    public void update(@PathVariable UUID id, @Valid @RequestBody UpdatePerson r, @AuthenticationPrincipal Jwt jwt) {
        CurrentUser user = CurrentUser.from(jwt);
        Map<String, Object> row = jdbc.sql("SELECT role, school_id FROM users WHERE id = :id").param("id", id)
                .query().listOfRows().stream().findFirst().orElseThrow(() -> ApiException.notFound("Person not found."));
        String role = (String) row.get("role");
        UUID school = (UUID) row.get("school_id");
        if (!MANAGED.contains(role) || school == null || (!user.isSuperAdmin() && !school.equals(user.schoolId()))) {
            throw ApiException.notFound("Person not found.");
        }
        requirePermission(jwt, permission(role, true));
        if (id.equals(user.id()) && Boolean.FALSE.equals(r.enabled())) throw ApiException.invalid("You cannot deactivate your own account.");
        if (r.classId() != null) {
            if (!role.equals("STUDENT")) throw ApiException.invalidField("classId", "Only students belong to a class");
            if (!access.classSchool(user, r.classId()).equals(school)) throw ApiException.invalidField("classId", "Choose a class of this school");
            jdbc.sql("UPDATE users SET class_id = :c WHERE id = :id").param("c", r.classId()).param("id", id).update();
        }
        if (r.fullName() != null) jdbc.sql("UPDATE users SET full_name = :n WHERE id = :id").param("n", r.fullName().trim()).param("id", id).update();
        if (r.phone() != null) jdbc.sql("UPDATE users SET phone = :p WHERE id = :id").param("p", r.phone().isBlank() ? null : r.phone().trim()).param("id", id).update();
        if (r.enabled() != null) {
            jdbc.sql("UPDATE users SET enabled = :e WHERE id = :id").param("e", r.enabled()).param("id", id).update();
            activity.record(user, r.enabled() ? "activated account" : "deactivated account", id.toString(), school, null);
        }
    }
}
