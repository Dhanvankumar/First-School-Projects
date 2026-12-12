-- A school can hide an item from students and parents without deleting it.
ALTER TABLE content_items ADD COLUMN published BOOLEAN NOT NULL DEFAULT TRUE;
