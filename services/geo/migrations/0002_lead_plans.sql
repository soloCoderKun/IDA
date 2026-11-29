-- Contact form: services of interest (comma-separated ids) and preferred call time.
ALTER TABLE leads ADD COLUMN plans TEXT;
ALTER TABLE leads ADD COLUMN preferred_time TEXT;
