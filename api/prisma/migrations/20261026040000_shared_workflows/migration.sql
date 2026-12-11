ALTER TABLE appointments ADD COLUMN checked_in_visit_no VARCHAR(20) NULL;
CREATE UNIQUE INDEX appointments_checked_in_visit_no_key ON appointments(checked_in_visit_no);
