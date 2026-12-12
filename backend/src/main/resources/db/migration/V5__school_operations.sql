-- School operations: subjects, timetable, attendance, assignments/homework, exams and marks.

CREATE TABLE subjects (
    id        UUID        PRIMARY KEY,
    school_id UUID        NOT NULL REFERENCES schools (id),
    name      VARCHAR(60) NOT NULL,
    name_key  VARCHAR(60) NOT NULL,
    CONSTRAINT uq_subjects UNIQUE (school_id, name_key)
);

-- Which subjects a class studies, and who teaches each.
CREATE TABLE class_subjects (
    id         UUID PRIMARY KEY,
    class_id   UUID NOT NULL REFERENCES school_classes (id),
    subject_id UUID NOT NULL REFERENCES subjects (id),
    teacher_id UUID REFERENCES users (id),
    CONSTRAINT uq_class_subjects UNIQUE (class_id, subject_id)
);
CREATE INDEX ix_class_subjects_teacher ON class_subjects (teacher_id);

CREATE TABLE timetable_entries (
    id         UUID PRIMARY KEY,
    class_id   UUID NOT NULL REFERENCES school_classes (id),
    subject_id UUID NOT NULL REFERENCES subjects (id),
    teacher_id UUID REFERENCES users (id),
    weekday    INTEGER NOT NULL,
    period     INTEGER NOT NULL,
    starts_at  TIME NOT NULL,
    ends_at    TIME NOT NULL,
    CONSTRAINT uq_timetable_slot UNIQUE (class_id, weekday, period),
    CONSTRAINT ck_timetable_weekday CHECK (weekday BETWEEN 1 AND 7)
);

CREATE TABLE attendance_records (
    id         UUID PRIMARY KEY,
    class_id   UUID NOT NULL REFERENCES school_classes (id),
    student_id UUID NOT NULL REFERENCES users (id),
    on_date    DATE NOT NULL,
    status     VARCHAR(8) NOT NULL,
    marked_by  UUID REFERENCES users (id),
    CONSTRAINT uq_attendance UNIQUE (student_id, on_date),
    CONSTRAINT ck_attendance_status CHECK (status IN ('PRESENT', 'ABSENT', 'LATE'))
);
CREATE INDEX ix_attendance_class_date ON attendance_records (class_id, on_date);

CREATE TABLE assignments (
    id              UUID          PRIMARY KEY,
    school_id       UUID          NOT NULL REFERENCES schools (id),
    class_id        UUID          NOT NULL REFERENCES school_classes (id),
    subject_id      UUID REFERENCES subjects (id),
    kind            VARCHAR(12)   NOT NULL,
    title           VARCHAR(160)  NOT NULL,
    description     VARCHAR(2000),
    due_on          DATE          NOT NULL,
    created_by      UUID REFERENCES users (id),
    created_by_name VARCHAR(80)   NOT NULL,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT ck_assignment_kind CHECK (kind IN ('ASSIGNMENT', 'HOMEWORK'))
);
CREATE INDEX ix_assignments_class ON assignments (class_id, due_on);

CREATE TABLE exams (
    id         UUID         PRIMARY KEY,
    school_id  UUID         NOT NULL REFERENCES schools (id),
    class_id   UUID         NOT NULL REFERENCES school_classes (id),
    subject_id UUID REFERENCES subjects (id),
    name       VARCHAR(120) NOT NULL,
    exam_date  DATE         NOT NULL,
    max_marks  INTEGER      NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT ck_exam_max CHECK (max_marks BETWEEN 1 AND 1000)
);
CREATE INDEX ix_exams_class ON exams (class_id, exam_date);

CREATE TABLE exam_results (
    exam_id    UUID NOT NULL REFERENCES exams (id),
    student_id UUID NOT NULL REFERENCES users (id),
    marks      DOUBLE PRECISION NOT NULL,
    PRIMARY KEY (exam_id, student_id)
);
