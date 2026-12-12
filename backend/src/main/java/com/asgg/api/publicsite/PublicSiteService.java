package com.asgg.api.publicsite;

import com.asgg.api.activity.ActivityService;
import com.asgg.api.common.ApiException;
import com.asgg.api.publicsite.PublicSiteDtos.Event;
import com.asgg.api.publicsite.PublicSiteDtos.EventRequest;
import com.asgg.api.publicsite.PublicSiteDtos.Notice;
import com.asgg.api.publicsite.PublicSiteDtos.NoticeRequest;
import com.asgg.api.publicsite.PublicSiteDtos.PartnerEnquiry;
import com.asgg.api.publicsite.PublicSiteDtos.PartnerEnquiryRequest;
import com.asgg.api.publicsite.PublicSiteDtos.PublicSchool;
import com.asgg.api.publicsite.PublicSiteDtos.ReviewRequest;
import com.asgg.api.security.CurrentUser;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Public website content. Everything visitors can read comes from here; nothing is hard-coded. */
@Service
public class PublicSiteService {

    private final JdbcClient jdbc;
    private final ActivityService activity;
    private final Clock clock;

    public PublicSiteService(JdbcClient jdbc, ActivityService activity, Clock clock) {
        this.jdbc = jdbc;
        this.activity = activity;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<PublicSchool> activeSchools() {
        return jdbc.sql("""
                SELECT id, name, city, district, state, board, phone, email, theme, tagline, about
                FROM schools WHERE status = 'ACTIVE' ORDER BY name
                """)
                .query((rs, n) -> new PublicSchool(rs.getString("id"), rs.getString("name"), rs.getString("city"),
                        rs.getString("district"), rs.getString("state"), rs.getString("board"), rs.getString("phone"),
                        rs.getString("email"), rs.getString("theme"), rs.getString("tagline"), rs.getString("about")))
                .list();
    }

    // ---- Partner enquiries ----

    @Transactional
    public void submitEnquiry(PartnerEnquiryRequest r) {
        jdbc.sql("""
                INSERT INTO partner_enquiries (id, school_name, principal_name, phone, email, city, district, state,
                    student_count, infrastructure, message, status, created_at)
                VALUES (:id, :schoolName, :principalName, :phone, :email, :city, :district, :state,
                    :studentCount, :infrastructure, :message, 'NEW', :now)
                """)
                .param("id", UUID.randomUUID())
                .param("schoolName", r.schoolName().trim())
                .param("principalName", r.principalName().trim())
                .param("phone", r.phone().trim())
                .param("email", r.email().trim().toLowerCase())
                .param("city", r.city().trim())
                .param("district", r.district().trim())
                .param("state", r.state().trim())
                .param("studentCount", r.studentCount())
                .param("infrastructure", blankToNull(r.infrastructure()))
                .param("message", blankToNull(r.message()))
                .param("now", now())
                .update();
    }

    @Transactional(readOnly = true)
    public List<PartnerEnquiry> enquiries(String status) {
        String where = status == null || status.isBlank() ? "" : "WHERE status = :status";
        var sql = jdbc.sql("SELECT * FROM partner_enquiries %s ORDER BY created_at DESC LIMIT 500".formatted(where));
        if (!where.isEmpty()) sql = sql.param("status", status);
        return sql.query(PublicSiteService::mapEnquiry).list();
    }

    @Transactional
    public void review(UUID id, ReviewRequest request, CurrentUser actor) {
        int changed = jdbc.sql("""
                UPDATE partner_enquiries SET status = :status, review_note = :note, reviewed_by = :by, reviewed_at = :at
                WHERE id = :id AND status = 'NEW'
                """)
                .param("status", request.status())
                .param("note", blankToNull(request.note()))
                .param("by", actor.fullName())
                .param("at", now())
                .param("id", id)
                .update();
        if (changed == 0) {
            boolean exists = jdbc.sql("SELECT COUNT(*) FROM partner_enquiries WHERE id = :id").param("id", id)
                    .query(Long.class).single() > 0;
            if (!exists) throw ApiException.notFound("Enquiry not found.");
            throw ApiException.conflict("This enquiry has already been reviewed.");
        }
        String school = jdbc.sql("SELECT school_name FROM partner_enquiries WHERE id = :id").param("id", id)
                .query(String.class).single();
        activity.record(actor, request.status().equals("APPROVED") ? "Approved partnership enquiry"
                : "Rejected partnership enquiry", school, null, request.note());
    }

    // ---- Notices ----

    @Transactional(readOnly = true)
    public List<Notice> notices(String category) {
        String where = category == null || category.isBlank() ? "" : "WHERE n.category = :category";
        var sql = jdbc.sql("""
                SELECT n.id, n.title, n.body, n.category, s.name AS school_name, n.published_at
                FROM notices n LEFT JOIN schools s ON s.id = n.school_id
                %s ORDER BY n.published_at DESC LIMIT 200
                """.formatted(where));
        if (!where.isEmpty()) sql = sql.param("category", category);
        return sql.query((rs, n) -> new Notice(rs.getString("id"), rs.getString("title"), rs.getString("body"),
                rs.getString("category"), rs.getString("school_name"),
                rs.getObject("published_at", OffsetDateTime.class).toInstant())).list();
    }

    @Transactional
    public void publishNotice(NoticeRequest r, CurrentUser actor) {
        UUID schoolId = actor.isSuperAdmin() ? optionalSchool(r.schoolId()) : requireOwnSchool(actor);
        jdbc.sql("""
                INSERT INTO notices (id, title, body, category, school_id, published_at, created_by)
                VALUES (:id, :title, :body, :category, :schoolId, :at, :by)
                """)
                .param("id", UUID.randomUUID())
                .param("title", r.title().trim())
                .param("body", r.body().trim())
                .param("category", r.category())
                .param("schoolId", schoolId)
                .param("at", now())
                .param("by", actor.fullName())
                .update();
        activity.record(actor, "Published notice", r.title().trim(), schoolId, null);
    }

    @Transactional
    public void deleteNotice(UUID id, CurrentUser actor) {
        if (jdbc.sql("DELETE FROM notices WHERE id = :id" + ownSchoolClause(actor)).param("id", id).params(ownSchoolParams(actor)).update() == 0) {
            throw ApiException.notFound("Notice not found.");
        }
        activity.record(actor, "Deleted notice", id.toString(), null, null);
    }

    // ---- Events ----

    @Transactional(readOnly = true)
    public List<Event> events() {
        return jdbc.sql("""
                SELECT e.id, e.title, e.description, e.location, e.starts_on, e.ends_on, s.name AS school_name
                FROM events e LEFT JOIN schools s ON s.id = e.school_id
                ORDER BY e.starts_on DESC LIMIT 200
                """)
                .query((rs, n) -> new Event(rs.getString("id"), rs.getString("title"), rs.getString("description"),
                        rs.getString("location"), rs.getObject("starts_on", java.time.LocalDate.class),
                        rs.getObject("ends_on", java.time.LocalDate.class), rs.getString("school_name")))
                .list();
    }

    @Transactional
    public void createEvent(EventRequest r, CurrentUser actor) {
        if (r.endsOn() != null && r.endsOn().isBefore(r.startsOn())) {
            throw ApiException.invalidField("endsOn", "The end date cannot be before the start date");
        }
        UUID schoolId = actor.isSuperAdmin() ? optionalSchool(r.schoolId()) : requireOwnSchool(actor);
        jdbc.sql("""
                INSERT INTO events (id, title, description, location, starts_on, ends_on, school_id, created_by, created_at)
                VALUES (:id, :title, :description, :location, :startsOn, :endsOn, :schoolId, :by, :at)
                """)
                .param("id", UUID.randomUUID())
                .param("title", r.title().trim())
                .param("description", r.description().trim())
                .param("location", blankToNull(r.location()))
                .param("startsOn", r.startsOn())
                .param("endsOn", r.endsOn())
                .param("schoolId", schoolId)
                .param("by", actor.fullName())
                .param("at", now())
                .update();
        activity.record(actor, "Created event", r.title().trim(), schoolId, null);
    }

    @Transactional
    public void deleteEvent(UUID id, CurrentUser actor) {
        if (jdbc.sql("DELETE FROM events WHERE id = :id" + ownSchoolClause(actor)).param("id", id).params(ownSchoolParams(actor)).update() == 0) {
            throw ApiException.notFound("Event not found.");
        }
        activity.record(actor, "Deleted event", id.toString(), null, null);
    }

    // ---- helpers ----

    /** School staff publish only for their own school; Super Admin may publish network-wide. */
    private static UUID requireOwnSchool(CurrentUser actor) {
        if (actor.schoolId() == null) throw ApiException.forbidden("Your account is not linked to a school.");
        return actor.schoolId();
    }

    private static String ownSchoolClause(CurrentUser actor) {
        return actor.isSuperAdmin() ? "" : " AND school_id = :ownSchool";
    }

    private static java.util.Map<String, Object> ownSchoolParams(CurrentUser actor) {
        return actor.isSuperAdmin() ? java.util.Map.of() : java.util.Map.of("ownSchool", actor.schoolId());
    }

    private UUID optionalSchool(String schoolId) {
        if (schoolId == null || schoolId.isBlank()) return null;
        UUID id;
        try {
            id = UUID.fromString(schoolId);
        } catch (IllegalArgumentException e) {
            throw ApiException.invalidField("schoolId", "Choose a valid school");
        }
        boolean exists = jdbc.sql("SELECT COUNT(*) FROM schools WHERE id = :id").param("id", id).query(Long.class)
                .single() > 0;
        if (!exists) throw ApiException.invalidField("schoolId", "Choose a valid school");
        return id;
    }

    private OffsetDateTime now() {
        return OffsetDateTime.ofInstant(clock.instant(), ZoneOffset.UTC);
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    private static PartnerEnquiry mapEnquiry(ResultSet rs, int row) throws SQLException {
        OffsetDateTime reviewed = rs.getObject("reviewed_at", OffsetDateTime.class);
        return new PartnerEnquiry(rs.getString("id"), rs.getString("school_name"), rs.getString("principal_name"),
                rs.getString("phone"), rs.getString("email"), rs.getString("city"), rs.getString("district"),
                rs.getString("state"), rs.getInt("student_count"), rs.getString("infrastructure"),
                rs.getString("message"), rs.getString("status"), rs.getString("review_note"),
                rs.getString("reviewed_by"), reviewed == null ? null : reviewed.toInstant(),
                rs.getObject("created_at", OffsetDateTime.class).toInstant());
    }
}
