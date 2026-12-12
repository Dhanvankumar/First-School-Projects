package com.asgg.api.school;

import com.asgg.api.activity.ActivityService;
import com.asgg.api.common.ApiException;
import com.asgg.api.common.PageResponse;
import com.asgg.api.school.SchoolDtos.CreateSchoolRequest;
import com.asgg.api.school.SchoolDtos.SchoolOption;
import com.asgg.api.school.SchoolDtos.SchoolResponse;
import com.asgg.api.school.SchoolDtos.UpdateStatusRequest;
import com.asgg.api.security.CurrentUser;
import com.asgg.api.security.RefreshTokenService;
import com.asgg.api.user.Role;
import com.asgg.api.user.User;
import com.asgg.api.user.UserRepository;
import jakarta.persistence.criteria.Predicate;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SchoolService {

    private static final Set<String> SORTABLE = Set.of("name", "code", "city", "district", "state", "board",
            "status", "createdAt", "studentCount", "teacherCount");
    private static final int MAX_PAGE_SIZE = 100;

    private final SchoolRepository schools;
    private final UserRepository users;
    private final ActivityService activity;
    private final RefreshTokenService refreshTokens;
    private final Clock clock;

    public SchoolService(SchoolRepository schools, UserRepository users, ActivityService activity,
            RefreshTokenService refreshTokens, Clock clock) {
        this.schools = schools;
        this.users = users;
        this.activity = activity;
        this.refreshTokens = refreshTokens;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PageResponse<SchoolResponse> list(int page, int size, String sort, String q, SchoolStatus status) {
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.clamp(size, 1, MAX_PAGE_SIZE), parseSort(sort));
        return PageResponse.of(schools.findAll(filter(q, status), pageable), SchoolResponse::of);
    }

    @Transactional(readOnly = true)
    public List<SchoolOption> options(CurrentUser user) {
        return schools.findAllByOrderByNameAsc().stream()
                .filter(s -> user.isSuperAdmin() || s.getId().equals(user.schoolId()))
                .map(s -> new SchoolOption(s.getId().toString(), s.getName(), s.getTheme()))
                .toList();
    }

    /** Registers the school (PENDING until activated) and its School Admin account. */
    @Transactional
    public SchoolResponse create(CreateSchoolRequest request, CurrentUser actor) {
        if (schools.existsByCode(request.code())) {
            throw ApiException.invalidField("code", "This school code is already in use");
        }
        if (users.existsByEmail(request.adminEmail())) {
            throw ApiException.invalidField("adminEmail", "An account with this email already exists");
        }
        Instant now = clock.instant();
        School school = schools.saveAndFlush(new School(request.code(), request.name(), request.city(), request.district(),
                request.state(), request.board(), request.phone(), request.email(), SchoolStatus.PENDING, now));

        // No password yet: the admin sets one through the invite flow before first sign-in.
        User admin = new User(request.adminName(), request.adminEmail(), Role.SCHOOL_ADMIN, school, now);
        admin.setPhone(request.adminPhone());
        users.saveAndFlush(admin);

        activity.record(actor, "registered school", school.getName(), school.getId(), null);
        return new SchoolResponse(school.getId().toString(), school.getCode(), school.getName(), school.getCity(),
                school.getDistrict(), school.getState(), school.getBoard(), admin.getFullName(), admin.getEmail(),
                school.getPhone(), 0, 0, school.getStatus(), school.getCreatedAt(), school.getTheme(), school.getTagline(), school.getAbout());
    }

    @Transactional(readOnly = true)
    public SchoolResponse get(UUID id, CurrentUser user) {
        School school = schools.findById(id).orElseThrow(() -> ApiException.notFound("School not found"));
        if (!user.isSuperAdmin() && !id.equals(user.schoolId())) throw ApiException.notFound("School not found");
        return SchoolResponse.of(school);
    }

    /** Super Admin may theme any school; a School Admin only their own. */
    @Transactional
    public void updateTheme(UUID schoolId, String theme, CurrentUser actor) {
        if (!SchoolDtos.THEMES.contains(theme)) throw ApiException.invalidField("theme", "Unknown theme");
        School school = schools.findById(schoolId).orElseThrow(() -> ApiException.notFound("School not found"));
        boolean allowed = actor.isSuperAdmin() || (actor.role() == Role.SCHOOL_ADMIN && schoolId.equals(actor.schoolId()));
        if (!allowed) throw ApiException.notFound("School not found");
        school.setTheme(theme);
        schools.save(school);
        activity.record(actor, "changed school theme", school.getName(), school.getId(), theme);
    }

    /** The school's public page text. Same rule as themes: own school only, unless Super Admin. */
    @Transactional
    public void updateProfile(UUID schoolId, SchoolDtos.ProfileRequest request, CurrentUser actor) {
        School school = schools.findById(schoolId).orElseThrow(() -> ApiException.notFound("School not found"));
        boolean allowed = actor.isSuperAdmin() || (actor.role() == Role.SCHOOL_ADMIN && schoolId.equals(actor.schoolId()));
        if (!allowed) throw ApiException.notFound("School not found");
        school.setTagline(blankToNull(request.tagline()));
        school.setAbout(blankToNull(request.about()));
        schools.save(school);
        activity.record(actor, "updated school page", school.getName(), school.getId(), null);
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    @Transactional
    public void updateStatus(UpdateStatusRequest request, CurrentUser actor) {
        Set<UUID> ids = new HashSet<>(request.ids());
        List<School> found = schools.findAllById(ids);
        if (found.size() != ids.size()) throw ApiException.notFound("One or more schools were not found.");

        Instant now = clock.instant();
        String reason = request.status() == SchoolStatus.SUSPENDED ? request.reason() : null;
        for (School school : found) {
            if (school.getStatus() == request.status()) continue;
            school.changeStatus(request.status(), reason, now);
            String action = request.status() == SchoolStatus.ACTIVE ? "activated school" : "suspended school";
            activity.record(actor, action, school.getName(), school.getId(), reason);
        }
        if (request.status() == SchoolStatus.SUSPENDED) {
            // Signed-in users of a suspended school lose their sessions at the next refresh.
            refreshTokens.revokeAllForUsers(users.findIdsBySchoolIds(ids));
        }
    }

    private static Specification<School> filter(String q, SchoolStatus status) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (status != null) predicates.add(cb.equal(root.get("status"), status));
            if (q != null && !q.isBlank()) {
                String pattern = "%" + q.trim().toLowerCase(Locale.ROOT)
                        .replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("name")), pattern, '\\'),
                        cb.like(cb.lower(root.get("code")), pattern, '\\'),
                        cb.like(cb.lower(root.get("city")), pattern, '\\'),
                        cb.like(cb.lower(root.get("district")), pattern, '\\')));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    /** Spring syntax "field,dir"; unknown fields fall back to newest first. */
    private static Sort parseSort(String sort) {
        Sort fallback = Sort.by(Sort.Direction.DESC, "createdAt");
        if (sort == null || sort.isBlank()) return fallback;
        String[] parts = sort.split(",");
        String field = parts[0].trim();
        if (!SORTABLE.contains(field)) return fallback;
        Sort.Direction direction = parts.length > 1 && "desc".equalsIgnoreCase(parts[1].trim())
                ? Sort.Direction.DESC : Sort.Direction.ASC;
        return Sort.by(direction, field).and(Sort.by("id"));
    }
}
