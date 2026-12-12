-- Each school can pick its own colour theme. NULL means "derive a stable default from the school code".
ALTER TABLE schools ADD COLUMN theme VARCHAR(20);
