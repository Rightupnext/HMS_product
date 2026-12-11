-- Adds the unique identifiers required by the front-office workflows.
-- Existing duplicates must be reconciled before this migration can succeed.
CREATE UNIQUE INDEX `departments_code_key` ON `departments` (`code`);
CREATE UNIQUE INDEX `doctors_code_key` ON `doctors` (`code`);
CREATE UNIQUE INDEX `patients_patient_no_key` ON `patients` (`patient_no`);
CREATE UNIQUE INDEX `op_visits_visit_no_key` ON `op_visits` (`visit_no`);
CREATE UNIQUE INDEX `wards_code_key` ON `wards` (`code`);
CREATE UNIQUE INDEX `rooms_code_key` ON `rooms` (`code`);
CREATE UNIQUE INDEX `beds_code_key` ON `beds` (`code`);
CREATE UNIQUE INDEX `ip_admissions_admission_no_key` ON `ip_admissions` (`admission_no`);
CREATE UNIQUE INDEX `ip_admissions_visit_no_key` ON `ip_admissions` (`visit_no`);
CREATE UNIQUE INDEX `appointments_appointment_no_key` ON `appointments` (`appointment_no`);
CREATE UNIQUE INDEX `counselling_sessions_session_no_key` ON `counselling_sessions` (`session_no`);
