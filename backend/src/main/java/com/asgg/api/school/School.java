package com.asgg.api.school;

import com.asgg.api.common.AssignedIdEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.Formula;

@Entity
@Table(name = "schools")
public class School extends AssignedIdEntity {

    @Id
    private UUID id;

    @Column(nullable = false)
    private String code;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String city;

    @Column(nullable = false)
    private String district;

    @Column(nullable = false)
    private String state;

    @Column(nullable = false)
    private String board;

    @Column(nullable = false)
    private String phone;

    @Column(nullable = false)
    private String email;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private SchoolStatus status;

    @Column(name = "status_reason")
    private String statusReason;

    @Column
    private String theme;

    @Column
    private String tagline;

    @Column
    private String about;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    // Derived, read-only columns. Being real properties, they can also be sorted on.
    @Formula("(select count(*) from users u where u.school_id = id and u.role = 'STUDENT')")
    private Long studentCount;

    @Formula("(select count(*) from users u where u.school_id = id and u.role = 'TEACHER')")
    private Long teacherCount;

    @Formula("(select u.full_name from users u where u.school_id = id and u.role = 'SCHOOL_ADMIN' "
            + "order by u.created_at limit 1)")
    private String adminName;

    @Formula("(select u.email from users u where u.school_id = id and u.role = 'SCHOOL_ADMIN' "
            + "order by u.created_at limit 1)")
    private String adminEmail;

    public String getTheme() { return theme; }
    public String getTagline() { return tagline; }
    public void setTagline(String tagline) { this.tagline = tagline; }
    public String getAbout() { return about; }
    public void setAbout(String about) { this.about = about; }
    public void setTheme(String theme) { this.theme = theme; }

    protected School() {}

    public School(String code, String name, String city, String district, String state, String board,
            String phone, String email, SchoolStatus status, Instant createdAt) {
        this.id = UUID.randomUUID();
        this.code = code;
        this.name = name;
        this.city = city;
        this.district = district;
        this.state = state;
        this.board = board;
        this.phone = phone;
        this.email = email;
        this.status = status;
        this.createdAt = createdAt;
        this.updatedAt = createdAt;
    }

    public void changeStatus(SchoolStatus status, String reason, Instant at) {
        this.status = status;
        this.statusReason = reason;
        this.updatedAt = at;
    }

    @Override
    public UUID getId() { return id; }
    public String getCode() { return code; }
    public String getName() { return name; }
    public String getCity() { return city; }
    public String getDistrict() { return district; }
    public String getState() { return state; }
    public String getBoard() { return board; }
    public String getPhone() { return phone; }
    public String getEmail() { return email; }
    public SchoolStatus getStatus() { return status; }
    public String getStatusReason() { return statusReason; }
    public Instant getCreatedAt() { return createdAt; }
    public long getStudentCount() { return studentCount == null ? 0 : studentCount; }
    public long getTeacherCount() { return teacherCount == null ? 0 : teacherCount; }
    public String getAdminName() { return adminName; }
    public String getAdminEmail() { return adminEmail; }
}
