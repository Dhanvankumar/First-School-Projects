package com.asgg.api.analytics;

import com.asgg.api.activity.ActivityService;
import com.asgg.api.activity.ActivityService.ActivityItem;
import com.asgg.api.analytics.AnalyticsService.Overview;
import com.asgg.api.analytics.AnalyticsService.SchoolComparisonRow;
import com.asgg.api.analytics.AnalyticsService.TrendPoint;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Super Admin analytics. Dates are inclusive ISO dates (yyyy-MM-dd). */
@RestController
@PreAuthorize("hasAuthority('platform:analytics:read')")
public class AnalyticsController {

    private final AnalyticsService analytics;
    private final ActivityService activity;

    public AnalyticsController(AnalyticsService analytics, ActivityService activity) {
        this.analytics = analytics;
        this.activity = activity;
    }

    public record TrendsResponse(List<TrendPoint> points) {}

    public record ComparisonResponse(List<SchoolComparisonRow> schools) {}

    public record ActivityResponse(List<ActivityItem> items) {}

    @GetMapping("/analytics/platform/overview")
    Overview overview(@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) UUID schoolId) {
        return analytics.overview(from, to, schoolId);
    }

    @GetMapping("/analytics/platform/trends")
    TrendsResponse trends(@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) UUID schoolId) {
        return new TrendsResponse(analytics.trends(from, to, schoolId));
    }

    @GetMapping("/analytics/platform/school-comparison")
    ComparisonResponse schoolComparison(@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "10") int limit) {
        return new ComparisonResponse(analytics.schoolComparison(from, to, limit));
    }

    @GetMapping("/activity")
    ActivityResponse activity(@RequestParam(defaultValue = "12") int limit,
            @RequestParam(required = false) UUID schoolId) {
        return new ActivityResponse(activity.recent(Math.clamp(limit, 1, 50), schoolId));
    }
}
