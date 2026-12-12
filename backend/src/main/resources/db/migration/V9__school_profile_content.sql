-- Public page content a school manages itself through the content management area.
ALTER TABLE schools ADD COLUMN tagline VARCHAR(160);
ALTER TABLE schools ADD COLUMN about VARCHAR(4000);
