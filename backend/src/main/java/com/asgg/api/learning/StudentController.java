package com.asgg.api.learning;

import com.asgg.api.common.ApiException;
import com.asgg.api.learning.StudentActivityService.Summary;
import com.asgg.api.security.CurrentUser;
import jakarta.validation.constraints.Pattern;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/students/me")
@PreAuthorize("hasRole('STUDENT')")
@Validated
public class StudentController {

    private static final String ID = "^[a-z0-9-]{1,60}$";

    private final StudentActivityService service;

    public StudentController(StudentActivityService service) {
        this.service = service;
    }

    /** Both fields optional; {@code watchedSeconds} is cumulative for the lesson, not a delta. */
    public record UpdateLessonProgressRequest(Boolean completed, Double watchedSeconds) {}

    @GetMapping("/activity")
    Summary activity(@AuthenticationPrincipal Jwt jwt) {
        CurrentUser user = CurrentUser.from(jwt);
        return service.summary(user.id(), user.fullName());
    }

    @PutMapping("/courses/{courseId}/lessons/{lessonId}/progress")
    Summary updateProgress(@PathVariable @Pattern(regexp = ID) String courseId,
            @PathVariable @Pattern(regexp = ID) String lessonId,
            @RequestBody UpdateLessonProgressRequest request, @AuthenticationPrincipal Jwt jwt) {
        Double watched = request.watchedSeconds();
        if (watched != null && (watched.isNaN() || watched.isInfinite() || watched < 0
                || watched > StudentActivityService.MAX_WATCHED_SECONDS)) {
            throw ApiException.invalidField("watchedSeconds", "Watched time must be between 0 and 6 hours");
        }
        if (!Boolean.TRUE.equals(request.completed()) && watched == null) {
            throw ApiException.invalid("Send completed: true or a watchedSeconds value.");
        }
        CurrentUser user = CurrentUser.from(jwt);
        return service.updateLessonProgress(user.id(), user.fullName(), courseId, lessonId, request.completed(),
                watched == null ? null : (long) Math.floor(watched));
    }
}
