package com.asgg.api.schoolclass;

import com.asgg.api.common.AssignedIdEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Locale;
import java.util.UUID;
import org.hibernate.annotations.Formula;

@Entity
@Table(name = "school_classes")
public class SchoolClass extends AssignedIdEntity {

    @Id
    private UUID id;

    @Column(name = "school_id", nullable = false)
    private UUID schoolId;

    @Column(nullable = false)
    private String name;

    @Column(name = "name_key", nullable = false)
    private String nameKey;

    @Column(nullable = false)
    private String section;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Formula("(select count(*) from users u where u.class_id = id and u.role = 'STUDENT')")
    private Long studentCount;

    protected SchoolClass() {}

    public SchoolClass(UUID schoolId, String name, String section, Instant createdAt) {
        this.id = UUID.randomUUID();
        this.schoolId = schoolId;
        this.name = name;
        this.nameKey = key(name);
        this.section = section;
        this.createdAt = createdAt;
    }

    static String key(String name) {
        return name.trim().toLowerCase(Locale.ROOT);
    }

    @Override
    public UUID getId() { return id; }
    public UUID getSchoolId() { return schoolId; }
    public String getName() { return name; }
    public String getSection() { return section; }
    public Instant getCreatedAt() { return createdAt; }
    public long getStudentCount() { return studentCount == null ? 0 : studentCount; }
}
