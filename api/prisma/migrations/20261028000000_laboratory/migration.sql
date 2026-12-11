-- CreateTable
CREATE TABLE `laboratory_requests` (
    `id` VARCHAR(80) NOT NULL,
    `patient_id` VARCHAR(30) NOT NULL,
    `patient_name` VARCHAR(180) NOT NULL,
    `age` SMALLINT NOT NULL,
    `sex` VARCHAR(20) NOT NULL,
    `mobile` VARCHAR(20) NOT NULL,
    `encounter_id` VARCHAR(80) NOT NULL DEFAULT '',
    `clinical_request_id` VARCHAR(80) NULL,
    `care_request_id` CHAR(36) NULL,
    `test_id` VARCHAR(80) NOT NULL DEFAULT '',
    `investigation` VARCHAR(180) NOT NULL,
    `sample` VARCHAR(100) NOT NULL,
    `doctor` VARCHAR(120) NOT NULL,
    `source` VARCHAR(10) NOT NULL,
    `document_date` DATE NOT NULL,
    `test_date` DATE NOT NULL,
    `test_time` CHAR(5) NOT NULL,
    `indication` TEXT NOT NULL,
    `notes` TEXT NOT NULL,
    `priority` VARCHAR(10) NOT NULL DEFAULT 'Routine',
    `status` VARCHAR(20) NOT NULL DEFAULT 'Requested',
    `requested_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `collected_at` DATETIME(3) NULL,
    `collected_by` CHAR(36) NULL,
    `revision` INTEGER NOT NULL DEFAULT 1,
    `created_by` CHAR(36) NOT NULL,
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `laboratory_requests_care_request_id_key`(`care_request_id`),
    INDEX `laboratory_requests_patient_id_requested_at_idx`(`patient_id`, `requested_at`),
    INDEX `laboratory_requests_status_priority_idx`(`status`, `priority`),
    UNIQUE INDEX `laboratory_requests_clinical_request_id_test_id_key`(`clinical_request_id`, `test_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `laboratory_reports` (
    `id` VARCHAR(80) NOT NULL,
    `request_id` VARCHAR(80) NOT NULL,
    `date` DATE NOT NULL,
    `remark` TEXT NOT NULL,
    `notes` TEXT NOT NULL,
    `result_checked` BOOLEAN NOT NULL DEFAULT false,
    `status` VARCHAR(30) NOT NULL DEFAULT 'Draft',
    `version` INTEGER NOT NULL DEFAULT 1,
    `revision` INTEGER NOT NULL DEFAULT 1,
    `review_checks` JSON NOT NULL,
    `review_remarks` TEXT NOT NULL,
    `approval_remarks` TEXT NOT NULL,
    `verified_by` VARCHAR(120) NULL,
    `verified_by_id` CHAR(36) NULL,
    `verified_at` DATETIME(3) NULL,
    `approved_by` VARCHAR(120) NULL,
    `approved_by_id` CHAR(36) NULL,
    `released_at` DATETIME(3) NULL,
    `printed_at` DATETIME(3) NULL,
    `created_by` CHAR(36) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `laboratory_reports_request_id_key`(`request_id`),
    INDEX `laboratory_reports_status_date_idx`(`status`, `date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `laboratory_result_values` (
    `id` CHAR(36) NOT NULL,
    `report_id` VARCHAR(80) NOT NULL,
    `position` INTEGER UNSIGNED NOT NULL,
    `parameter` VARCHAR(180) NOT NULL,
    `value` VARCHAR(500) NOT NULL,
    `unit` VARCHAR(60) NOT NULL,
    `reference` VARCHAR(150) NOT NULL,

    UNIQUE INDEX `laboratory_result_values_report_id_parameter_key`(`report_id`, `parameter`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `laboratory_previous_records` (
    `report_id` VARCHAR(80) NOT NULL,
    `patient_id` VARCHAR(30) NOT NULL,
    `investigation` VARCHAR(180) NOT NULL,
    `doctor` VARCHAR(120) NOT NULL,
    `date` DATE NOT NULL,
    `sample` VARCHAR(100) NOT NULL,
    `reason` TEXT NOT NULL,

    PRIMARY KEY (`report_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `laboratory_audits` (
    `id` CHAR(36) NOT NULL,
    `request_id` VARCHAR(80) NOT NULL,
    `report_id` VARCHAR(80) NULL,
    `revision` INTEGER NOT NULL,
    `action` VARCHAR(80) NOT NULL,
    `actor_id` CHAR(36) NOT NULL,
    `actor` VARCHAR(120) NOT NULL,
    `note` TEXT NOT NULL,
    `snapshot` JSON NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `laboratory_audits_request_id_created_at_idx`(`request_id`, `created_at`),
    INDEX `laboratory_audits_report_id_revision_idx`(`report_id`, `revision`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `laboratory_conversations` (
    `id` CHAR(36) NOT NULL,
    `report_id` VARCHAR(80) NOT NULL,
    `reference` VARCHAR(180) NOT NULL,
    `engine` VARCHAR(40) NOT NULL DEFAULT 'Record-based assistant',
    `created_by` CHAR(36) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `laboratory_conversations_created_by_report_id_idx`(`created_by`, `report_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `laboratory_messages` (
    `id` CHAR(36) NOT NULL,
    `conversation_id` CHAR(36) NOT NULL,
    `position` INTEGER UNSIGNED NOT NULL,
    `role` VARCHAR(10) NOT NULL,
    `text` TEXT NOT NULL,
    `kind` VARCHAR(20) NULL,
    `context` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `laboratory_messages_conversation_id_position_key`(`conversation_id`, `position`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `laboratory_attachments` (
    `id` CHAR(36) NOT NULL,
    `report_id` VARCHAR(80) NOT NULL,
    `name` VARCHAR(200) NOT NULL,
    `mime` VARCHAR(50) NOT NULL,
    `size` INTEGER UNSIGNED NOT NULL,
    `content` LONGBLOB NOT NULL,
    `uploaded_by` CHAR(36) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `laboratory_attachments_report_id_created_at_idx`(`report_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `laboratory_requests` ADD CONSTRAINT `laboratory_requests_patient_id_fkey` FOREIGN KEY (`patient_id`) REFERENCES `patients`(`patient_no`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `laboratory_reports` ADD CONSTRAINT `laboratory_reports_request_id_fkey` FOREIGN KEY (`request_id`) REFERENCES `laboratory_requests`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `laboratory_result_values` ADD CONSTRAINT `laboratory_result_values_report_id_fkey` FOREIGN KEY (`report_id`) REFERENCES `laboratory_reports`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `laboratory_previous_records` ADD CONSTRAINT `laboratory_previous_records_report_id_fkey` FOREIGN KEY (`report_id`) REFERENCES `laboratory_reports`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `laboratory_audits` ADD CONSTRAINT `laboratory_audits_request_id_fkey` FOREIGN KEY (`request_id`) REFERENCES `laboratory_requests`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `laboratory_audits` ADD CONSTRAINT `laboratory_audits_report_id_fkey` FOREIGN KEY (`report_id`) REFERENCES `laboratory_reports`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `laboratory_conversations` ADD CONSTRAINT `laboratory_conversations_report_id_fkey` FOREIGN KEY (`report_id`) REFERENCES `laboratory_reports`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `laboratory_messages` ADD CONSTRAINT `laboratory_messages_conversation_id_fkey` FOREIGN KEY (`conversation_id`) REFERENCES `laboratory_conversations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `laboratory_attachments` ADD CONSTRAINT `laboratory_attachments_report_id_fkey` FOREIGN KEY (`report_id`) REFERENCES `laboratory_reports`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
