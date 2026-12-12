package com.asgg.api.content;

import com.asgg.api.academics.Access;
import com.asgg.api.activity.ActivityService;
import com.asgg.api.common.ApiException;
import com.asgg.api.security.CurrentUser;
import com.asgg.api.user.Role;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.io.IOException;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/**
 * Class-wise content library. Staff manage their own school's PDFs and video links; students see only what is
 * placed in their class and parents only their children's classes. Other schools' items look like missing ones.
 */
@RestController
@RequestMapping("/content")
public class ContentController {

    private static final long MAX_BYTES = 25L * 1024 * 1024;

    private final JdbcClient jdbc;
    private final Access access;
    private final ActivityService activity;
    private final Clock clock;
    private final Path storage;

    public ContentController(JdbcClient jdbc, Access access, ActivityService activity, Clock clock,
            @Value("${app.storage.dir:./data/files}") String storageDir) {
        this.jdbc = jdbc;
        this.access = access;
        this.activity = activity;
        this.clock = clock;
        this.storage = Path.of(storageDir).toAbsolutePath().normalize();
    }

    public record Item(String id, String kind, String title, String classId, String classLabel, String subjectId,
            String subjectName, String chapter, String fileName, Long sizeBytes, String videoUrl, Instant createdAt, boolean published) {}

    public record VideoRequest(
            @NotBlank(message = "Enter a title") @Size(max = 160) String title,
            @NotBlank(message = "Paste the video link") @Size(max = 500) String url,
            UUID classId, UUID subjectId, @Size(max = 120) String chapter) {}

    public record UpdateRequest(
            @NotBlank(message = "Enter a title") @Size(max = 160) String title,
            UUID classId, UUID subjectId, @Size(max = 120) String chapter, Boolean published) {}

    private static final String SELECT = """
            SELECT i.id, i.kind, i.title, i.class_id, c.name || ' - ' || c.section AS class_label, i.subject_id,
                   s.name AS subject_name, i.chapter, i.file_name, i.size_bytes, i.video_url, i.created_at, i.published
            FROM content_items i
            LEFT JOIN school_classes c ON c.id = i.class_id
            LEFT JOIN subjects s ON s.id = i.subject_id
            """;

    private Item map(java.sql.ResultSet rs) throws java.sql.SQLException {
        return new Item(rs.getString("id"), rs.getString("kind"), rs.getString("title"), rs.getString("class_id"),
                rs.getString("class_label"), rs.getString("subject_id"), rs.getString("subject_name"),
                rs.getString("chapter"), rs.getString("file_name"), (Long) rs.getObject("size_bytes"),
                rs.getString("video_url"), rs.getTimestamp("created_at").toInstant(), rs.getBoolean("published"));
    }

    /** Class ids a student or parent may see content for. */
    private List<UUID> audienceClasses(CurrentUser user) {
        if (user.role() == Role.STUDENT) {
            return jdbc.sql("SELECT class_id FROM users WHERE id = :id AND class_id IS NOT NULL").param("id", user.id())
                    .query(UUID.class).list();
        }
        return jdbc.sql("""
                SELECT DISTINCT s.class_id FROM guardian_links g JOIN users s ON s.id = g.student_id
                WHERE g.parent_id = :p AND s.class_id IS NOT NULL""").param("p", user.id()).query(UUID.class).list();
    }

    private boolean isViewer(CurrentUser user) {
        return user.role() == Role.STUDENT || user.role() == Role.PARENT;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('content:read')")
    @Transactional(readOnly = true)
    public List<Item> list(@RequestParam(required = false) UUID schoolId, @AuthenticationPrincipal Jwt jwt) {
        CurrentUser user = CurrentUser.from(jwt);
        UUID school = access.school(user, isViewer(user) ? null : schoolId);
        if (isViewer(user)) {
            List<UUID> classes = audienceClasses(user);
            if (classes.isEmpty()) return List.of();
            return jdbc.sql(SELECT + " WHERE i.school_id = :s AND i.class_id IN (:cls) AND i.published = true ORDER BY i.created_at DESC LIMIT 1000")
                    .param("s", school).param("cls", classes).query((rs, n) -> map(rs)).list();
        }
        return jdbc.sql(SELECT + " WHERE i.school_id = :s ORDER BY i.created_at DESC LIMIT 1000")
                .param("s", school).query((rs, n) -> map(rs)).list();
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('content:write')")
    @Transactional
    public Item uploadPdf(@RequestParam MultipartFile file, @RequestParam String title,
            @RequestParam(required = false) UUID schoolId, @RequestParam(required = false) UUID classId,
            @RequestParam(required = false) UUID subjectId, @RequestParam(required = false) String chapter,
            @AuthenticationPrincipal Jwt jwt) throws IOException {
        CurrentUser user = CurrentUser.from(jwt);
        UUID school = access.school(user, schoolId);
        String cleanTitle = requireTitle(title);
        placement(user, school, classId, subjectId);
        String original = file.getOriginalFilename() == null ? "document.pdf" : Path.of(file.getOriginalFilename()).getFileName().toString();
        if (!original.toLowerCase(Locale.ROOT).endsWith(".pdf")) throw ApiException.invalidField("file", "Only PDF files can be uploaded");
        if (file.isEmpty() || file.getSize() > MAX_BYTES) throw ApiException.invalidField("file", "Choose a PDF up to 25 MB");
        byte[] bytes = file.getBytes();
        if (bytes.length < 5 || !new String(bytes, 0, 5, StandardCharsets.ISO_8859_1).equals("%PDF-")) {
            throw ApiException.invalidField("file", "This file is not a valid PDF");
        }
        UUID id = UUID.randomUUID();
        String key = id + ".pdf";
        Files.createDirectories(storage);
        Files.write(storage.resolve(key), bytes);
        jdbc.sql("""
                INSERT INTO content_items (id, school_id, kind, title, class_id, subject_id, chapter, file_name,
                    content_type, storage_key, size_bytes, created_by, created_at)
                VALUES (:id, :s, 'PDF', :t, :c, :sub, :ch, :fn, 'application/pdf', :k, :sz, :by, :at)""")
                .param("id", id).param("s", school).param("t", cleanTitle).param("c", classId).param("sub", subjectId)
                .param("ch", blankToNull(chapter)).param("fn", original).param("k", key).param("sz", (long) bytes.length)
                .param("by", user.id()).param("at", java.sql.Timestamp.from(clock.instant())).update();
        activity.record(user, "added content", cleanTitle, school, "PDF");
        return one(id);
    }

    @PostMapping("/video")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('content:write')")
    @Transactional
    public Item addVideo(@Valid @RequestBody VideoRequest request, @RequestParam(required = false) UUID schoolId,
            @AuthenticationPrincipal Jwt jwt) {
        CurrentUser user = CurrentUser.from(jwt);
        UUID school = access.school(user, schoolId);
        String url = request.url().trim();
        try {
            URI uri = URI.create(url);
            if (uri.getHost() == null || !("https".equals(uri.getScheme()) || "http".equals(uri.getScheme()))) throw new IllegalArgumentException();
        } catch (IllegalArgumentException e) {
            throw ApiException.invalidField("url", "Enter a valid http or https link");
        }
        placement(user, school, request.classId(), request.subjectId());
        UUID id = UUID.randomUUID();
        jdbc.sql("""
                INSERT INTO content_items (id, school_id, kind, title, class_id, subject_id, chapter, video_url, created_by, created_at)
                VALUES (:id, :s, 'VIDEO', :t, :c, :sub, :ch, :u, :by, :at)""")
                .param("id", id).param("s", school).param("t", requireTitle(request.title())).param("c", request.classId())
                .param("sub", request.subjectId()).param("ch", blankToNull(request.chapter())).param("u", url)
                .param("by", user.id()).param("at", java.sql.Timestamp.from(clock.instant())).update();
        activity.record(user, "added content", request.title().trim(), school, "Video");
        return one(id);
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasAuthority('content:write')")
    @Transactional
    public Item update(@PathVariable UUID id, @Valid @RequestBody UpdateRequest request, @AuthenticationPrincipal Jwt jwt) {
        CurrentUser user = CurrentUser.from(jwt);
        Map<String, Object> row = owned(id, user);
        UUID school = (UUID) row.get("school_id");
        placement(user, school, request.classId(), request.subjectId());
        jdbc.sql("UPDATE content_items SET title = :t, class_id = :c, subject_id = :sub, chapter = :ch, published = COALESCE(:pub, published) WHERE id = :id")
                .param("t", requireTitle(request.title())).param("c", request.classId()).param("sub", request.subjectId())
                .param("ch", blankToNull(request.chapter())).param("pub", request.published()).param("id", id).update();
        activity.record(user, "updated content", request.title().trim(), school, null);
        return one(id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAuthority('content:write')")
    @Transactional
    public void delete(@PathVariable UUID id, @AuthenticationPrincipal Jwt jwt) throws IOException {
        CurrentUser user = CurrentUser.from(jwt);
        Map<String, Object> row = owned(id, user);
        jdbc.sql("DELETE FROM content_items WHERE id = :id").param("id", id).update();
        if (row.get("storage_key") != null) Files.deleteIfExists(storage.resolve((String) row.get("storage_key")));
        activity.record(user, "removed content", (String) row.get("title"), (UUID) row.get("school_id"), null);
    }

    @GetMapping("/{id}/file")
    @PreAuthorize("hasAuthority('content:read')")
    @Transactional(readOnly = true)
    public ResponseEntity<Resource> file(@PathVariable UUID id, @AuthenticationPrincipal Jwt jwt) {
        CurrentUser user = CurrentUser.from(jwt);
        Map<String, Object> row = jdbc.sql("SELECT school_id, class_id, kind, file_name, storage_key, published FROM content_items WHERE id = :id")
                .param("id", id).query().listOfRows().stream().findFirst().orElseThrow(() -> ApiException.notFound("Content not found."));
        UUID school = (UUID) row.get("school_id");
        if (!user.isSuperAdmin() && !school.equals(user.schoolId())) throw ApiException.notFound("Content not found.");
        if (isViewer(user) && (!Boolean.TRUE.equals(row.get("published")) || !audienceClasses(user).contains((UUID) row.get("class_id")))) throw ApiException.notFound("Content not found.");
        if (row.get("storage_key") == null) throw ApiException.notFound("This item has no file.");
        Path path = storage.resolve((String) row.get("storage_key")).normalize();
        if (!path.startsWith(storage) || !Files.isReadable(path)) throw ApiException.notFound("The file is missing.");
        String name = ((String) row.get("file_name")).replaceAll("[\\r\\n\"]", "_");
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + name + "\"")
                .header("X-Content-Type-Options", "nosniff")
                .header(HttpHeaders.CACHE_CONTROL, "private, no-store")
                .body(new FileSystemResource(path));
    }

    // ---- helpers ----

    private Item one(UUID id) {
        return jdbc.sql(SELECT + " WHERE i.id = :id").param("id", id).query((rs, n) -> map(rs)).single();
    }

    /** The item if the caller may change it: any item of the school for admins, only own uploads for teachers. */
    private Map<String, Object> owned(UUID id, CurrentUser user) {
        Map<String, Object> row = jdbc.sql("SELECT school_id, title, storage_key, created_by FROM content_items WHERE id = :id")
                .param("id", id).query().listOfRows().stream().findFirst().orElseThrow(() -> ApiException.notFound("Content not found."));
        UUID school = (UUID) row.get("school_id");
        if (!user.isSuperAdmin() && !school.equals(user.schoolId())) throw ApiException.notFound("Content not found.");
        if (user.role() == Role.TEACHER && !user.id().equals(row.get("created_by"))) {
            throw ApiException.forbidden("Teachers can change only the content they added.");
        }
        return row;
    }

    /** Class and subject must belong to the school; a teacher may only place content in a class they teach. */
    private void placement(CurrentUser user, UUID school, UUID classId, UUID subjectId) {
        if (classId != null) {
            UUID classSchool = access.classForStaff(user, classId);
            if (!classSchool.equals(school)) throw ApiException.notFound("Class not found.");
        }
        access.requireSubjectInSchool(subjectId, school);
    }

    private static String requireTitle(String title) {
        String t = title == null ? "" : title.trim();
        if (t.isEmpty() || t.length() > 160) throw ApiException.invalidField("title", "Enter a title up to 160 characters");
        return t;
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
