-- CreateTable
CREATE TABLE `nursing_entries` (
    `id` CHAR(36) NOT NULL,
    `patient_no` VARCHAR(30) NOT NULL,
    `encounter_no` VARCHAR(50) NOT NULL,
    `kind` VARCHAR(30) NOT NULL,
    `status` VARCHAR(20) NOT NULL,
    `data` JSON NOT NULL,
    `related_id` CHAR(36) NULL,
    `amends_id` CHAR(36) NULL,
    `amendment_reason` TEXT NULL,
    `recorded_by` CHAR(36) NOT NULL,
    `recorded_name` VARCHAR(120) NOT NULL,
    `revision` INTEGER NOT NULL DEFAULT 1,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `nursing_entries_patient_no_encounter_no_kind_idx`(`patient_no`, `encounter_no`, `kind`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `nurse_shifts` (
    `id` CHAR(36) NOT NULL,
    `nurse_id` CHAR(36) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `ward_code` VARCHAR(10) NOT NULL,
    `start_at` DATETIME(3) NOT NULL,
    `end_at` DATETIME(3) NOT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'Scheduled',

    INDEX `nurse_shifts_nurse_id_start_at_idx`(`nurse_id`, `start_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `nursing_handovers` (
    `id` CHAR(36) NOT NULL,
    `patient_no` VARCHAR(30) NOT NULL,
    `encounter_no` VARCHAR(50) NOT NULL,
    `from_shift_id` CHAR(36) NOT NULL,
    `to_shift_id` CHAR(36) NOT NULL,
    `from_nurse_id` CHAR(36) NOT NULL,
    `to_nurse_id` CHAR(36) NOT NULL,
    `data` JSON NOT NULL,
    `source` JSON NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'Draft',
    `revision` INTEGER NOT NULL DEFAULT 1,
    `submitted_at` DATETIME(3) NULL,
    `acknowledged_at` DATETIME(3) NULL,
    `receipt_notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `nursing_handovers_from_shift_id_to_shift_id_encounter_no_key`(`from_shift_id`, `to_shift_id`, `encounter_no`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `shift_change_requests` (
    `id` CHAR(36) NOT NULL,
    `shift_id` CHAR(36) NOT NULL,
    `nurse_id` CHAR(36) NOT NULL,
    `notes` TEXT NOT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'Requested',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
