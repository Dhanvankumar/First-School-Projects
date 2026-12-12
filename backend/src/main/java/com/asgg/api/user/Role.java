package com.asgg.api.user;

import java.util.List;

/** Roles and the fine-grained permissions each one carries (mirrors src/constants/roles.ts). */
public enum Role {
    SUPER_ADMIN(Permissions.ALL),
    SCHOOL_ADMIN(List.of("class:read", "class:write", "student:read", "student:write", "teacher:read",
            "teacher:write", "attendance:read", "attendance:write", "course:read", "assignment:read", "assignment:write",
            "exam:read", "exam:write", "notification:write", "report:read", "content:read", "content:write")),
    TEACHER(List.of("student:read", "attendance:read", "attendance:write", "assignment:read", "assignment:write",
            "exam:read", "exam:write", "content:read", "content:write")),
    STUDENT(List.of("content:read")),
    PARENT(List.of("content:read"));

    private final List<String> permissions;

    Role(List<String> permissions) {
        this.permissions = permissions;
    }

    public List<String> permissions() {
        return permissions;
    }

    public static final class Permissions {
        public static final String PLATFORM_ANALYTICS_READ = "platform:analytics:read";
        public static final String SCHOOL_READ = "school:read";
        public static final String SCHOOL_CREATE = "school:create";
        public static final String SCHOOL_STATUS_UPDATE = "school:status:update";
        public static final String CLASS_READ = "class:read";
        public static final String CLASS_WRITE = "class:write";

        public static final List<String> ALL = List.of(PLATFORM_ANALYTICS_READ, SCHOOL_READ, SCHOOL_CREATE,
                SCHOOL_STATUS_UPDATE, CLASS_READ, CLASS_WRITE, "student:read", "student:write", "teacher:read",
                "teacher:write", "course:read", "course:write", "attendance:read", "attendance:write",
                "assignment:read", "assignment:write", "exam:read", "exam:write", "finance:read",
                "notification:write", "report:read", "audit:read", "settings:write", "partner:review", "content:read", "content:write");

        private Permissions() {}
    }
}
