package com.asgg.api.school;

import com.asgg.api.common.PageResponse;
import com.asgg.api.school.SchoolDtos.CreateSchoolRequest;
import com.asgg.api.school.SchoolDtos.SchoolOption;
import com.asgg.api.school.SchoolDtos.SchoolResponse;
import com.asgg.api.school.SchoolDtos.UpdateStatusRequest;
import com.asgg.api.security.CurrentUser;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/schools")
public class SchoolController {

    private final SchoolService service;

    public SchoolController(SchoolService service) {
        this.service = service;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('school:read')")
    PageResponse<SchoolResponse> list(@RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) SchoolStatus status) {
        return service.list(page, size, sort, q, status);
    }

    @GetMapping("/{id}")
    SchoolResponse get(@org.springframework.web.bind.annotation.PathVariable java.util.UUID id, @AuthenticationPrincipal Jwt jwt) {
        return service.get(id, CurrentUser.from(jwt));
    }

    @GetMapping("/options")
    List<SchoolOption> options(@AuthenticationPrincipal Jwt jwt) {
        return service.options(CurrentUser.from(jwt));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('school:create')")
    SchoolResponse create(@Valid @RequestBody CreateSchoolRequest request, @AuthenticationPrincipal Jwt jwt) {
        return service.create(request, CurrentUser.from(jwt));
    }

    @PatchMapping("/{id}/theme")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void updateTheme(@org.springframework.web.bind.annotation.PathVariable java.util.UUID id,
            @Valid @RequestBody SchoolDtos.ThemeRequest request, @AuthenticationPrincipal Jwt jwt) {
        service.updateTheme(id, request.theme(), CurrentUser.from(jwt));
    }

    @PatchMapping("/{id}/profile")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void updateProfile(@org.springframework.web.bind.annotation.PathVariable java.util.UUID id,
            @Valid @RequestBody SchoolDtos.ProfileRequest request, @AuthenticationPrincipal Jwt jwt) {
        service.updateProfile(id, request, CurrentUser.from(jwt));
    }

    @PatchMapping("/status")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAuthority('school:status:update')")
    void updateStatus(@Valid @RequestBody UpdateStatusRequest request, @AuthenticationPrincipal Jwt jwt) {
        service.updateStatus(request, CurrentUser.from(jwt));
    }
}
