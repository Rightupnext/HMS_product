CREATE TABLE `nurse_assignments` (
 `id` CHAR(36) NOT NULL, `nurse_id` CHAR(36) NOT NULL,
 `patient_no` VARCHAR(30) NOT NULL, `encounter_no` VARCHAR(50) NOT NULL, `active` BOOLEAN NOT NULL DEFAULT true,
 UNIQUE INDEX `nurse_assignments_nurse_id_encounter_no_key` (`nurse_id`,`encounter_no`), PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE TABLE `nursing_records` (
 `id` CHAR(36) NOT NULL, `patient_no` VARCHAR(30) NOT NULL, `encounter_no` VARCHAR(50) NOT NULL,
 `kind` VARCHAR(20) NOT NULL, `data` JSON NOT NULL, `revision` INTEGER NOT NULL DEFAULT 1,
 `recorded_by` CHAR(36) NOT NULL, `recorded_name` VARCHAR(120) NOT NULL,
 `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), `updated_at` DATETIME(3) NOT NULL,
 INDEX `nursing_records_patient_no_encounter_no_kind_idx` (`patient_no`,`encounter_no`,`kind`), PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
