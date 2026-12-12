-- E-Library: study material uploaded centrally (shared with all or selected schools) or by a single school.

CREATE TABLE library_resources (
    id              UUID         PRIMARY KEY,
    title           VARCHAR(160) NOT NULL,
    description     VARCHAR(1000),
    kind            VARCHAR(24)  NOT NULL,
    class_label     VARCHAR(40),
    subject         VARCHAR(60),
    file_name       VARCHAR(200) NOT NULL,
    content_type    VARCHAR(100) NOT NULL,
    size_bytes      BIGINT       NOT NULL,
    -- Opaque name on disk / in the object store; never derived from the uploaded file name.
    storage_key     VARCHAR(80)  NOT NULL,
    visibility      VARCHAR(16)  NOT NULL,
    -- NULL = published by the central institution.
    owner_school_id UUID REFERENCES schools (id),
    uploaded_by     UUID REFERENCES users (id),
    uploaded_by_name VARCHAR(80) NOT NULL,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_library_storage_key UNIQUE (storage_key),
    CONSTRAINT ck_library_kind CHECK (kind IN ('BOOK', 'CHAPTER', 'NOTES', 'WORKSHEET', 'PRACTICE_PAPER', 'PREVIOUS_PAPER', 'SYLLABUS')),
    CONSTRAINT ck_library_visibility CHECK (visibility IN ('ALL_SCHOOLS', 'SELECTED', 'SCHOOL_ONLY'))
);
CREATE INDEX ix_library_owner ON library_resources (owner_school_id, created_at);
CREATE INDEX ix_library_visibility ON library_resources (visibility, created_at);

CREATE TABLE library_resource_grants (
    resource_id UUID NOT NULL REFERENCES library_resources (id),
    school_id   UUID NOT NULL REFERENCES schools (id),
    PRIMARY KEY (resource_id, school_id)
);
CREATE INDEX ix_library_grants_school ON library_resource_grants (school_id);
