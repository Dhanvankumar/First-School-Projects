package com.asgg.api.academics;

import com.asgg.api.common.ApiException;
import com.asgg.api.security.CurrentUser;
import com.asgg.api.user.Role;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/** Tenant checks shared by every school-operations endpoint. Foreign ids look like missing ones (404). */
@Component
public class Access {

    private final JdbcClient jdbc;

    public Access(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    /** The school a request acts on: own school for staff, the requested one for Super Admin. */
    public UUID school(CurrentUser user, UUID requested) {
        if (user.isSuperAdmin()) {
            if (requested == null) throw ApiException.invalidField("schoolId", "Choose a school");
            if (!exists("schools", requested)) throw ApiException.notFound("School not found.");
            return requested;
        }
        if (user.schoolId() == null) throw ApiException.forbidden("Your account is not linked to a school.");
        if (requested != null && !requested.equals(user.schoolId())) throw ApiException.forbidden("You can only access your own school.");
        return user.schoolId();
    }

    /** Returns the class's school after checking the caller may act on it. */
    public UUID classSchool(CurrentUser user, UUID classId) {
        UUID school = jdbc.sql("SELECT school_id FROM school_classes WHERE id = :id").param("id", classId)
                .query(UUID.class).optional().orElseThrow(() -> ApiException.notFound("Class not found."));
        if (!user.isSuperAdmin() && !school.equals(user.schoolId())) throw ApiException.notFound("Class not found.");
        return school;
    }

    /** Teachers may only act on classes they teach; school and Super Admins on any class of their school. */
    public UUID classForStaff(CurrentUser user, UUID classId) {
        UUID school = classSchool(user, classId);
        if (user.role() == Role.TEACHER && !teaches(user.id(), classId)) {
            throw ApiException.forbidden("You are not assigned to this class.");
        }
        return school;
    }

    public boolean teaches(UUID teacherId, UUID classId) {
        return jdbc.sql("SELECT count(*) FROM class_subjects WHERE class_id = :c AND teacher_id = :t")
                .param("c", classId).param("t", teacherId).query(Long.class).single() > 0;
    }

    public void requireSubjectInSchool(UUID subjectId, UUID schoolId) {
        if (subjectId == null) return;
        Long n = jdbc.sql("SELECT count(*) FROM subjects WHERE id = :id AND school_id = :s")
                .param("id", subjectId).param("s", schoolId).query(Long.class).single();
        if (n == 0) throw ApiException.invalidField("subjectId", "Choose a subject from this school");
    }

    public void requireTeacherInSchool(UUID teacherId, UUID schoolId) {
        if (teacherId == null) return;
        Long n = jdbc.sql("SELECT count(*) FROM users WHERE id = :id AND school_id = :s AND role = 'TEACHER' AND enabled = true")
                .param("id", teacherId).param("s", schoolId).query(Long.class).single();
        if (n == 0) throw ApiException.invalidField("teacherId", "Choose a teacher from this school");
    }

    private boolean exists(String table, UUID id) {
        return jdbc.sql("SELECT count(*) FROM " + table + " WHERE id = :id").param("id", id).query(Long.class).single() > 0;
    }
}
