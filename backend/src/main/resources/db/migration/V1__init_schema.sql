-- Core schema. Portable SQL: runs on PostgreSQL (production) and H2 in PostgreSQL mode (dev).

CREATE TABLE schools (
    id            UUID         PRIMARY KEY,
    code          VARCHAR(12)  NOT NULL,
    name          VARCHAR(120) NOT NULL,
    city          VARCHAR(60)  NOT NULL,
    district      VARCHAR(60)  NOT NULL,
    state         VARCHAR(60)  NOT NULL,
    board         VARCHAR(20)  NOT NULL,
    phone         VARCHAR(20)  NOT NULL,
    email         VARCHAR(254) NOT NULL,
    status        VARCHAR(16)  NOT NULL,
    status_reason VARCHAR(500),
    created_at    TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at    TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_schools_code UNIQUE (code),
    CONSTRAINT ck_schools_status CHECK (status IN ('ACTIVE', 'SUSPENDED', 'PENDING'))
);
CREATE INDEX ix_schools_status ON schools (status);
CREATE INDEX ix_schools_created_at ON schools (created_at);

CREATE TABLE school_classes (
    id         UUID        PRIMARY KEY,
    school_id  UUID        NOT NULL REFERENCES schools (id),
    name       VARCHAR(60) NOT NULL,
    -- Lower-cased name, so "Class 6" and "class 6" count as the same class.
    name_key   VARCHAR(60) NOT NULL,
    section    VARCHAR(20) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_school_classes UNIQUE (school_id, name_key, section)
);

CREATE TABLE users (
    id            UUID         PRIMARY KEY,
    full_name     VARCHAR(80)  NOT NULL,
    email         VARCHAR(254) NOT NULL,
    -- NULL until the account owner sets a password (invite flow).
    password_hash VARCHAR(100),
    role          VARCHAR(16)  NOT NULL,
    school_id     UUID REFERENCES schools (id),
    class_id      UUID REFERENCES school_classes (id),
    phone         VARCHAR(20),
    avatar_url    VARCHAR(500),
    enabled       BOOLEAN      NOT NULL,
    created_at    TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_users_email UNIQUE (email),
    CONSTRAINT ck_users_role CHECK (role IN ('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT', 'PARENT'))
);
CREATE INDEX ix_users_school_role ON users (school_id, role);
CREATE INDEX ix_users_class ON users (class_id);

-- Parent (view-only) accounts linked to their children.
CREATE TABLE guardian_links (
    parent_id  UUID NOT NULL REFERENCES users (id),
    student_id UUID NOT NULL REFERENCES users (id),
    PRIMARY KEY (parent_id, student_id)
);

-- Opaque refresh tokens, stored only as SHA-256 hashes. Rotated on every use;
-- reusing a rotated token outside the grace window revokes the whole family.
CREATE TABLE refresh_tokens (
    id          UUID        PRIMARY KEY,
    user_id     UUID        NOT NULL REFERENCES users (id),
    token_hash  VARCHAR(64) NOT NULL,
    family_id   UUID        NOT NULL,
    expires_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    rotated_at  TIMESTAMP WITH TIME ZONE,
    revoked_at  TIMESTAMP WITH TIME ZONE,
    CONSTRAINT uq_refresh_tokens_hash UNIQUE (token_hash)
);
CREATE INDEX ix_refresh_tokens_family ON refresh_tokens (family_id);
CREATE INDEX ix_refresh_tokens_user ON refresh_tokens (user_id);

CREATE TABLE courses (
    id         VARCHAR(40)  PRIMARY KEY,
    title      VARCHAR(120) NOT NULL,
    category   VARCHAR(80)  NOT NULL,
    sort_order INT          NOT NULL
);

CREATE TABLE lessons (
    id           VARCHAR(60)  PRIMARY KEY,
    course_id    VARCHAR(40)  NOT NULL REFERENCES courses (id),
    title        VARCHAR(200) NOT NULL,
    module_title VARCHAR(200) NOT NULL,
    sort_order   INT          NOT NULL
);
CREATE INDEX ix_lessons_course ON lessons (course_id);

CREATE TABLE course_enrollments (
    student_id  UUID        NOT NULL REFERENCES users (id),
    course_id   VARCHAR(40) NOT NULL REFERENCES courses (id),
    enrolled_at TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (student_id, course_id)
);

CREATE TABLE lesson_progress (
    student_id      UUID        NOT NULL REFERENCES users (id),
    lesson_id       VARCHAR(60) NOT NULL REFERENCES lessons (id),
    course_id       VARCHAR(40) NOT NULL REFERENCES courses (id),
    watched_seconds BIGINT      NOT NULL,
    completed_at    TIMESTAMP WITH TIME ZONE,
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (student_id, lesson_id)
);

-- Append-only learning log: drives watch-time charts, streaks and recent activity.
CREATE TABLE learning_events (
    id                  UUID        PRIMARY KEY,
    student_id          UUID        NOT NULL REFERENCES users (id),
    course_id           VARCHAR(40) NOT NULL REFERENCES courses (id),
    lesson_id           VARCHAR(60) NOT NULL REFERENCES lessons (id),
    event_type          VARCHAR(20) NOT NULL,
    watch_delta_seconds BIGINT      NOT NULL,
    occurred_at         TIMESTAMP WITH TIME ZONE NOT NULL,
    occurred_on         DATE        NOT NULL,
    CONSTRAINT ck_learning_events_type CHECK (event_type IN ('WATCHED', 'COMPLETED'))
);
CREATE INDEX ix_learning_events_student_day ON learning_events (student_id, occurred_on);
CREATE INDEX ix_learning_events_day ON learning_events (occurred_on);

-- One row per user per day they used the platform (daily active users).
CREATE TABLE user_activity_days (
    user_id   UUID NOT NULL REFERENCES users (id),
    active_on DATE NOT NULL,
    PRIMARY KEY (user_id, active_on)
);
CREATE INDEX ix_user_activity_days_day ON user_activity_days (active_on);

-- Audit trail and the dashboard's "recent activity" feed.
CREATE TABLE activity_log (
    id          UUID         PRIMARY KEY,
    actor_id    UUID REFERENCES users (id),
    actor_name  VARCHAR(80)  NOT NULL,
    actor_role  VARCHAR(16)  NOT NULL,
    action      VARCHAR(120) NOT NULL,
    target      VARCHAR(200) NOT NULL,
    school_id   UUID REFERENCES schools (id),
    detail      VARCHAR(500),
    occurred_at TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE INDEX ix_activity_log_occurred ON activity_log (occurred_at);
CREATE INDEX ix_activity_log_school ON activity_log (school_id, occurred_at);
