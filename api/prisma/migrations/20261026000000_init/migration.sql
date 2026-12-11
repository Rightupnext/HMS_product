-- CreateTable
CREATE TABLE `departments` (
    `id` CHAR(36) NOT NULL,
    `code` VARCHAR(20) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `doctors` (
    `id` CHAR(36) NOT NULL,
    `code` VARCHAR(20) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `department_id` CHAR(36) NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `patients` (
    `id` CHAR(36) NOT NULL,
    `patient_no` VARCHAR(20) NOT NULL,
    `salutation` VARCHAR(10) NULL,
    `first_name` VARCHAR(80) NOT NULL,
    `last_name` VARCHAR(80) NULL,
    `date_of_birth` DATE NULL,
    `age_years` SMALLINT NOT NULL,
    `gender` VARCHAR(10) NOT NULL,
    `mobile` VARCHAR(20) NOT NULL,
    `alt_mobile` VARCHAR(20) NULL,
    `email` VARCHAR(160) NULL,
    `marital_status` VARCHAR(20) NULL,
    `father_name` VARCHAR(120) NULL,
    `spouse_name` VARCHAR(120) NULL,
    `mother_name` VARCHAR(120) NULL,
    `blood_group` VARCHAR(5) NULL,
    `registration_type` VARCHAR(20) NOT NULL DEFAULT 'New',
    `photo` MEDIUMTEXT NULL,
    `notes` TEXT NULL,
    `referral_type` VARCHAR(40) NULL,
    `referral_name` VARCHAR(120) NULL,
    `referral_details` VARCHAR(255) NULL,
    `insurance` VARCHAR(60) NULL,
    `policy_number` VARCHAR(60) NULL,
    `nationality` VARCHAR(40) NULL,
    `religion` VARCHAR(40) NULL,
    `government_id` VARCHAR(40) NULL,
    `same_address` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `patient_addresses` (
    `id` CHAR(36) NOT NULL,
    `patient_id` CHAR(36) NOT NULL,
    `type` ENUM('COMMUNICATION', 'PERMANENT') NOT NULL,
    `line` VARCHAR(255) NULL,
    `area` VARCHAR(120) NULL,
    `city` VARCHAR(80) NULL,
    `pincode` CHAR(6) NULL,
    `state` VARCHAR(60) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `op_visits` (
    `id` CHAR(36) NOT NULL,
    `visit_no` VARCHAR(20) NOT NULL,
    `token_no` INTEGER NULL,
    `visit_date` DATE NOT NULL,
    `patient_id` CHAR(36) NOT NULL,
    `consultant_id` CHAR(36) NULL,
    `department_id` CHAR(36) NULL,
    `speciality` VARCHAR(80) NULL,
    `purpose` VARCHAR(255) NULL,
    `visit_type` VARCHAR(30) NOT NULL DEFAULT 'Out Patient',
    `grade` VARCHAR(20) NOT NULL DEFAULT 'GENERAL',
    `payment_mode` VARCHAR(20) NULL,
    `case_id` VARCHAR(60) NULL,
    `is_package` BOOLEAN NOT NULL DEFAULT false,
    `package_name` VARCHAR(120) NULL,
    `notes` TEXT NULL,
    `referral_type` VARCHAR(40) NULL,
    `referred_by` VARCHAR(120) NULL,
    `referral_detail` VARCHAR(255) NULL,
    `status` ENUM('WAITING', 'IN_CONSULTING', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'WAITING',
    `lab_bill` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `service_bill` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `other_amount` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `bill_status` ENUM('PENDING', 'PARTIAL', 'PAID') NOT NULL DEFAULT 'PENDING',
    `source` ENUM('FRONT_DESK', 'REGISTRATION') NOT NULL DEFAULT 'FRONT_DESK',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `op_visit_fees` (
    `id` CHAR(36) NOT NULL,
    `op_visit_id` CHAR(36) NOT NULL,
    `item` VARCHAR(60) NOT NULL,
    `amount` DECIMAL(12, 2) NOT NULL,
    `payment_mode` VARCHAR(20) NOT NULL,
    `earned_doctor_id` CHAR(36) NULL,
    `earned_amount` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `wards` (
    `id` CHAR(36) NOT NULL,
    `code` VARCHAR(10) NOT NULL,
    `name` VARCHAR(80) NOT NULL,
    `type` VARCHAR(20) NOT NULL,
    `tariff` DECIMAL(12, 2) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `rooms` (
    `id` CHAR(36) NOT NULL,
    `ward_id` CHAR(36) NOT NULL,
    `code` VARCHAR(20) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `beds` (
    `id` CHAR(36) NOT NULL,
    `code` VARCHAR(20) NOT NULL,
    `label` VARCHAR(10) NOT NULL,
    `room_id` CHAR(36) NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ip_admissions` (
    `id` CHAR(36) NOT NULL,
    `admission_no` VARCHAR(20) NOT NULL,
    `visit_no` VARCHAR(20) NULL,
    `patient_id` CHAR(36) NOT NULL,
    `doctor_id` CHAR(36) NULL,
    `bed_id` CHAR(36) NOT NULL,
    `admitted_at` DATETIME(0) NOT NULL,
    `reason` TEXT NULL,
    `details` TEXT NULL,
    `status` ENUM('ADMITTED', 'CRITICAL', 'DISCHARGED', 'CANCELLED') NOT NULL DEFAULT 'ADMITTED',
    `discharge_summary` TEXT NULL,
    `discharged_at` DATETIME(3) NULL,
    `intimation_at` DATETIME(3) NULL,
    `cancelled_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `bed_transfers` (
    `id` CHAR(36) NOT NULL,
    `admission_id` CHAR(36) NOT NULL,
    `from_bed_id` CHAR(36) NOT NULL,
    `to_bed_id` CHAR(36) NOT NULL,
    `transferred_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `appointments` (
    `id` CHAR(36) NOT NULL,
    `appointment_no` VARCHAR(20) NOT NULL,
    `patient_id` CHAR(36) NOT NULL,
    `doctor_id` CHAR(36) NOT NULL,
    `slot_at` DATETIME(0) NOT NULL,
    `reason` VARCHAR(255) NULL,
    `status` ENUM('BOOKED', 'CHECKED_IN', 'RESCHEDULED', 'CANCELLED') NOT NULL DEFAULT 'BOOKED',
    `follow_up_id` CHAR(36) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `counselling_sessions` (
    `id` CHAR(36) NOT NULL,
    `session_no` VARCHAR(20) NOT NULL,
    `patient_id` CHAR(36) NOT NULL,
    `session_type` ENUM('PRE', 'POST', 'FOLLOW_UP') NOT NULL,
    `session_at` DATETIME(0) NOT NULL,
    `notes` TEXT NOT NULL,
    `counsellor` VARCHAR(120) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `follow_ups` (
    `id` CHAR(36) NOT NULL,
    `patient_id` CHAR(36) NOT NULL,
    `doctor_id` CHAR(36) NULL,
    `due_date` DATE NOT NULL,
    `from_visit_no` VARCHAR(20) NULL,
    `advice` VARCHAR(255) NULL,
    `status` ENUM('PENDING', 'SCHEDULED', 'CLOSED') NOT NULL DEFAULT 'PENDING',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `number_sequences` (
    `key` VARCHAR(60) NOT NULL,
    `value` INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (`key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `doctors` ADD CONSTRAINT `doctors_department_id_fkey` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `patient_addresses` ADD CONSTRAINT `patient_addresses_patient_id_fkey` FOREIGN KEY (`patient_id`) REFERENCES `patients`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `op_visits` ADD CONSTRAINT `op_visits_patient_id_fkey` FOREIGN KEY (`patient_id`) REFERENCES `patients`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `op_visits` ADD CONSTRAINT `op_visits_consultant_id_fkey` FOREIGN KEY (`consultant_id`) REFERENCES `doctors`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `op_visits` ADD CONSTRAINT `op_visits_department_id_fkey` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `op_visit_fees` ADD CONSTRAINT `op_visit_fees_op_visit_id_fkey` FOREIGN KEY (`op_visit_id`) REFERENCES `op_visits`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `op_visit_fees` ADD CONSTRAINT `op_visit_fees_earned_doctor_id_fkey` FOREIGN KEY (`earned_doctor_id`) REFERENCES `doctors`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `rooms` ADD CONSTRAINT `rooms_ward_id_fkey` FOREIGN KEY (`ward_id`) REFERENCES `wards`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `beds` ADD CONSTRAINT `beds_room_id_fkey` FOREIGN KEY (`room_id`) REFERENCES `rooms`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ip_admissions` ADD CONSTRAINT `ip_admissions_patient_id_fkey` FOREIGN KEY (`patient_id`) REFERENCES `patients`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ip_admissions` ADD CONSTRAINT `ip_admissions_doctor_id_fkey` FOREIGN KEY (`doctor_id`) REFERENCES `doctors`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ip_admissions` ADD CONSTRAINT `ip_admissions_bed_id_fkey` FOREIGN KEY (`bed_id`) REFERENCES `beds`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `bed_transfers` ADD CONSTRAINT `bed_transfers_admission_id_fkey` FOREIGN KEY (`admission_id`) REFERENCES `ip_admissions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `bed_transfers` ADD CONSTRAINT `bed_transfers_from_bed_id_fkey` FOREIGN KEY (`from_bed_id`) REFERENCES `beds`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `bed_transfers` ADD CONSTRAINT `bed_transfers_to_bed_id_fkey` FOREIGN KEY (`to_bed_id`) REFERENCES `beds`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `appointments` ADD CONSTRAINT `appointments_patient_id_fkey` FOREIGN KEY (`patient_id`) REFERENCES `patients`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `appointments` ADD CONSTRAINT `appointments_doctor_id_fkey` FOREIGN KEY (`doctor_id`) REFERENCES `doctors`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `appointments` ADD CONSTRAINT `appointments_follow_up_id_fkey` FOREIGN KEY (`follow_up_id`) REFERENCES `follow_ups`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `counselling_sessions` ADD CONSTRAINT `counselling_sessions_patient_id_fkey` FOREIGN KEY (`patient_id`) REFERENCES `patients`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `follow_ups` ADD CONSTRAINT `follow_ups_patient_id_fkey` FOREIGN KEY (`patient_id`) REFERENCES `patients`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `follow_ups` ADD CONSTRAINT `follow_ups_doctor_id_fkey` FOREIGN KEY (`doctor_id`) REFERENCES `doctors`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
