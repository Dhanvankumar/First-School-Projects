package com.asgg.api.schoolclass;

import com.asgg.api.activity.ActivityService;
import com.asgg.api.common.ApiException;
import com.asgg.api.school.School;
import com.asgg.api.school.SchoolRepository;
import com.asgg.api.security.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Classes and sections of one school, scoped to the caller's own school unless Super Admin. */
@RestController
@RequestMapping("/schools/{schoolId}/classes")
public class SchoolClassController {

    private final SchoolClassRepository classes;
    private final SchoolRepository schools;
    private final ActivityService activity;
    private final Clock clock;

    public SchoolClassController(SchoolClassRepository classes, SchoolRepository schools, ActivityService activity,
            Clock clock) {
        this.classes = classes;
        this.schools = schools;
        this.activity = activity;
        this.clock = clock;
    }

    public record SchoolClassResponse(String id, String schoolId, String name, String section, long studentCount,
            Instant createdAt) {

        static SchoolClassResponse of(SchoolClass c) {
            return new SchoolClassResponse(c.getId().toString(), c.getSchoolId().toString(), c.getName(),
                    c.getSection(), c.getStudentCount(), c.getCreatedAt());
        }
    }

    public record CreateClassRequest(
            @NotBlank(message = "Enter a class name")
            @Size(min = 2, max = 60, message = "Class name must be 2–60 characters") String name,
            @NotBlank(message = "Enter a section")
            @Size(max = 20, message = "Section must be 20 characters or fewer") String section) {

        public CreateClassRequest {
            name = name == null ? null : name.trim();
            section = section == null ? null : section.trim().toUpperCase(Locale.ROOT);
        }
    }

    @GetMapping
    @PreAuthorize("hasAuthority('class:read')")
    @Transactional(readOnly = true)
    public List<SchoolClassResponse> list(@PathVariable UUID schoolId, @AuthenticationPrincipal Jwt jwt) {
        requireSchool(schoolId, CurrentUser.from(jwt));
        return classes.findForSchool(schoolId).stream().map(SchoolClassResponse::of).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('class:write')")
    @Transactional
    public SchoolClassResponse create(@PathVariable UUID schoolId, @Valid @RequestBody CreateClassRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        CurrentUser user = CurrentUser.from(jwt);
        School school = requireSchool(schoolId, user);
        if (classes.exists(schoolId, SchoolClass.key(request.name()), request.section())) {
            throw ApiException.invalidField("name", "This class and section already exist at this school");
        }
        SchoolClass created = classes.save(new SchoolClass(schoolId, request.name(), request.section(), clock.instant()));
        activity.record(user, "created class", request.name() + " – " + request.section(), school.getId(), null);
        return SchoolClassResponse.of(created);
    }

    private School requireSchool(UUID schoolId, CurrentUser user) {
        School school = schools.findById(schoolId).orElseThrow(() -> ApiException.notFound("School not found."));
        user.requireSchoolAccess(schoolId);
        return school;
    }
}
