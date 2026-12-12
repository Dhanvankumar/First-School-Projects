-- Public website content: partnership enquiries, notices and events.

CREATE TABLE partner_enquiries (
    id              UUID         PRIMARY KEY,
    school_name     VARCHAR(120) NOT NULL,
    principal_name  VARCHAR(80)  NOT NULL,
    phone           VARCHAR(20)  NOT NULL,
    email           VARCHAR(254) NOT NULL,
    city            VARCHAR(60)  NOT NULL,
    district        VARCHAR(60)  NOT NULL,
    state           VARCHAR(60)  NOT NULL,
    student_count   INTEGER      NOT NULL,
    infrastructure  VARCHAR(500),
    message         VARCHAR(1000),
    status          VARCHAR(16)  NOT NULL,
    review_note     VARCHAR(500),
    reviewed_by     VARCHAR(80),
    reviewed_at     TIMESTAMP WITH TIME ZONE,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT ck_partner_enquiries_status CHECK (status IN ('NEW', 'APPROVED', 'REJECTED'))
);
CREATE INDEX ix_partner_enquiries_status ON partner_enquiries (status, created_at);

CREATE TABLE notices (
    id           UUID          PRIMARY KEY,
    title        VARCHAR(160)  NOT NULL,
    body         VARCHAR(4000) NOT NULL,
    category     VARCHAR(24)   NOT NULL,
    school_id    UUID REFERENCES schools (id),
    published_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_by   VARCHAR(80)   NOT NULL,
    CONSTRAINT ck_notices_category CHECK (category IN ('ANNOUNCEMENT', 'ACADEMIC', 'EXAMINATION', 'GENERAL'))
);
CREATE INDEX ix_notices_published ON notices (published_at);

CREATE TABLE events (
    id          UUID          PRIMARY KEY,
    title       VARCHAR(160)  NOT NULL,
    description VARCHAR(2000) NOT NULL,
    location    VARCHAR(160),
    starts_on   DATE          NOT NULL,
    ends_on     DATE,
    school_id   UUID REFERENCES schools (id),
    created_by  VARCHAR(80)   NOT NULL,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE INDEX ix_events_starts_on ON events (starts_on);
