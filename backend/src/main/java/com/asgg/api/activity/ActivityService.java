package com.asgg.api.activity;

import com.asgg.api.config.AppProperties;
import com.asgg.api.security.CurrentUser;
import com.asgg.api.user.Role;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;

/** Audit trail (who did what) plus the per-day "was active" marks behind daily-active-user charts. */
@Service
public class ActivityService {

    private final JdbcClient jdbc;
    private final Clock clock;
    private final AppProperties properties;

    public ActivityService(JdbcClient jdbc, Clock clock, AppProperties properties) {
        this.jdbc = jdbc;
        this.clock = clock;
        this.properties = properties;
    }

    public record ActivityItem(String id, String actorName, Role actorRole, String action, String target,
            String schoolName, Instant occurredAt) {}

    public void record(CurrentUser actor, String action, String target, UUID schoolId, String detail) {
        record(actor.id(), actor.fullName(), actor.role(), action, target, schoolId, detail, clock.instant());
    }

    public void record(UUID actorId, String actorName, Role actorRole, String action, String target, UUID schoolId,
            String detail, Instant at) {
        jdbc.sql("""
                INSERT INTO activity_log (id, actor_id, actor_name, actor_role, action, target, school_id, detail, occurred_at)
                VALUES (:id, :actorId, :actorName, :actorRole, :action, :target, :schoolId, :detail, :at)
                """)
                .param("id", UUID.randomUUID())
                .param("actorId", actorId)
                .param("actorName", actorName)
                .param("actorRole", actorRole.name())
                .param("action", truncate(action, 120))
                .param("target", truncate(target, 200))
                .param("schoolId", schoolId)
                .param("detail", truncate(detail, 500))
                .param("at", OffsetDateTime.ofInstant(at, ZoneOffset.UTC))
                .update();
    }

    public List<ActivityItem> recent(int limit, UUID schoolId) {
        String where = schoolId == null ? "" : "WHERE a.school_id = :schoolId";
        var sql = jdbc.sql("""
                SELECT a.id, a.actor_name, a.actor_role, a.action, a.target, s.name AS school_name, a.occurred_at
                FROM activity_log a LEFT JOIN schools s ON s.id = a.school_id
                %s
                ORDER BY a.occurred_at DESC
                LIMIT :limit
                """.formatted(where)).param("limit", limit);
        if (schoolId != null) sql = sql.param("schoolId", schoolId);
        return sql.query((rs, row) -> new ActivityItem(rs.getString("id"), rs.getString("actor_name"),
                Role.valueOf(rs.getString("actor_role")), rs.getString("action"), rs.getString("target"),
                rs.getString("school_name"), rs.getObject("occurred_at", OffsetDateTime.class).toInstant())).list();
    }

    /** Marks the user active today (idempotent). */
    public void markActive(UUID userId) {
        LocalDate today = LocalDate.now(clock.withZone(properties.zone()));
        markActive(userId, today);
    }

    public void markActive(UUID userId, LocalDate day) {
        try {
            jdbc.sql("""
                    INSERT INTO user_activity_days (user_id, active_on)
                    SELECT :userId, :day WHERE NOT EXISTS
                      (SELECT 1 FROM user_activity_days WHERE user_id = :userId AND active_on = :day)
                    """).param("userId", userId).param("day", day).update();
        } catch (DuplicateKeyException ignored) {
            // A concurrent request marked the same day first.
        }
    }

    private static String truncate(String value, int max) {
        return value == null || value.length() <= max ? value : value.substring(0, max);
    }
}
