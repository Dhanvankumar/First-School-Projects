-- Class-wise content library: PDFs (stored on disk) and video links a school arranges by class, subject and chapter.
-- class_id NULL means "Unassigned": visible to school staff only until it is placed in a class.
CREATE TABLE content_items (
    id           UUID          PRIMARY KEY,
    school_id    UUID          NOT NULL REFERENCES schools (id),
    kind         VARCHAR(10)   NOT NULL,
    title        VARCHAR(160)  NOT NULL,
    class_id     UUID          REFERENCES school_classes (id),
    subject_id   UUID          REFERENCES subjects (id),
    chapter      VARCHAR(120),
    file_name    VARCHAR(255),
    content_type VARCHAR(100),
    storage_key  VARCHAR(80),
    size_bytes   BIGINT,
    video_url    VARCHAR(500),
    created_by   UUID          NOT NULL REFERENCES users (id),
    created_at   TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT ck_content_kind CHECK (kind IN ('PDF', 'VIDEO'))
);
CREATE INDEX ix_content_school_class ON content_items (school_id, class_id);
