package com.asgg.api.publicsite;

import com.asgg.api.publicsite.PublicSiteDtos.Event;
import com.asgg.api.publicsite.PublicSiteDtos.EventRequest;
import com.asgg.api.publicsite.PublicSiteDtos.Notice;
import com.asgg.api.publicsite.PublicSiteDtos.NoticeRequest;
import com.asgg.api.publicsite.PublicSiteDtos.PartnerEnquiry;
import com.asgg.api.publicsite.PublicSiteDtos.PartnerEnquiryRequest;
import com.asgg.api.publicsite.PublicSiteDtos.PublicSchool;
import com.asgg.api.publicsite.PublicSiteDtos.ReviewRequest;
import com.asgg.api.security.CurrentUser;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class PublicSiteController {

    private final PublicSiteService service;

    public PublicSiteController(PublicSiteService service) {
        this.service = service;
    }

    // ---- Public (no sign-in) ----

    @GetMapping("/public/schools")
    List<PublicSchool> schools() {
        return service.activeSchools();
    }

    @GetMapping("/public/notices")
    List<Notice> publicNotices(@RequestParam(required = false) String category) {
        return service.notices(category);
    }

    @GetMapping("/public/events")
    List<Event> publicEvents() {
        return service.events();
    }

    @PostMapping("/public/partner-enquiries")
    @ResponseStatus(HttpStatus.CREATED)
    void submit(@Valid @RequestBody PartnerEnquiryRequest request) {
        service.submitEnquiry(request);
    }

    // ---- Super Admin ----

    @GetMapping("/partner-enquiries")
    @PreAuthorize("hasAuthority('partner:review')")
    List<PartnerEnquiry> enquiries(@RequestParam(required = false) String status) {
        return service.enquiries(status);
    }

    @PatchMapping("/partner-enquiries/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAuthority('partner:review')")
    void review(@PathVariable UUID id, @Valid @RequestBody ReviewRequest request, @AuthenticationPrincipal Jwt jwt) {
        service.review(id, request, CurrentUser.from(jwt));
    }

    @PostMapping("/notices")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('notification:write')")
    void publishNotice(@Valid @RequestBody NoticeRequest request, @AuthenticationPrincipal Jwt jwt) {
        service.publishNotice(request, CurrentUser.from(jwt));
    }

    @DeleteMapping("/notices/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAuthority('notification:write')")
    void deleteNotice(@PathVariable UUID id, @AuthenticationPrincipal Jwt jwt) {
        service.deleteNotice(id, CurrentUser.from(jwt));
    }

    @PostMapping("/events")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('notification:write')")
    void createEvent(@Valid @RequestBody EventRequest request, @AuthenticationPrincipal Jwt jwt) {
        service.createEvent(request, CurrentUser.from(jwt));
    }

    @DeleteMapping("/events/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAuthority('notification:write')")
    void deleteEvent(@PathVariable UUID id, @AuthenticationPrincipal Jwt jwt) {
        service.deleteEvent(id, CurrentUser.from(jwt));
    }
}
