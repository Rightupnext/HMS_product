-- CreateTable
CREATE TABLE `departments` (
    `id` CHAR(36) NOT NULL,
    `code` VARCHAR(20) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `departments_code_key`(`code`),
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

    UNIQUE INDEX `doctors_code_key`(`code`),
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

    UNIQUE INDEX `patients_patient_no_key`(`patient_no`),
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

    UNIQUE INDEX `op_visits_visit_no_key`(`visit_no`),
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
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `code` VARCHAR(10) NOT NULL,
    `name` VARCHAR(80) NOT NULL,
    `type` VARCHAR(20) NOT NULL,
    `tariff` DECIMAL(12, 2) NOT NULL,

    UNIQUE INDEX `wards_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `rooms` (
    `id` CHAR(36) NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `ward_id` CHAR(36) NOT NULL,
    `code` VARCHAR(20) NOT NULL,

    UNIQUE INDEX `rooms_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `beds` (
    `id` CHAR(36) NOT NULL,
    `code` VARCHAR(20) NOT NULL,
    `label` VARCHAR(10) NOT NULL,
    `room_id` CHAR(36) NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `beds_code_key`(`code`),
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

    UNIQUE INDEX `ip_admissions_admission_no_key`(`admission_no`),
    UNIQUE INDEX `ip_admissions_visit_no_key`(`visit_no`),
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
    `checked_in_visit_no` VARCHAR(20) NULL,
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

    UNIQUE INDEX `appointments_checked_in_visit_no_key`(`checked_in_visit_no`),
    UNIQUE INDEX `appointments_appointment_no_key`(`appointment_no`),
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

    UNIQUE INDEX `counselling_sessions_session_no_key`(`session_no`),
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
    `priority` ENUM('HIGH', 'MEDIUM', 'LOW') NULL,
    `outreach_status` ENUM('PENDING', 'CONTACTED', 'NOT_REACHABLE', 'CONFIRMED') NOT NULL DEFAULT 'PENDING',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `number_sequences` (
    `key` VARCHAR(60) NOT NULL,
    `value` INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (`key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `accounts` (
    `settings` JSON NULL,
    `id` CHAR(36) NOT NULL,
    `email` VARCHAR(160) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `role` VARCHAR(20) NOT NULL,
    `password_hash` VARCHAR(200) NOT NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `accounts_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `account_sessions` (
    `id` CHAR(36) NOT NULL,
    `token_hash` CHAR(64) NOT NULL,
    `account_id` CHAR(36) NOT NULL,
    `expires_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `account_sessions_token_hash_key`(`token_hash`),
    INDEX `account_sessions_expires_at_idx`(`expires_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `clinical_datasets` (
    `kind` VARCHAR(30) NOT NULL,
    `revision` INTEGER NOT NULL DEFAULT 0,
    `payload` JSON NOT NULL,
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`kind`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `clinical_audit` (
    `id` CHAR(36) NOT NULL,
    `kind` VARCHAR(30) NOT NULL,
    `revision` INTEGER NOT NULL,
    `actor_id` CHAR(36) NOT NULL,
    `action` VARCHAR(30) NOT NULL,
    `payload` JSON NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `clinical_audit_kind_created_at_idx`(`kind`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `clinical_files` (
    `id` VARCHAR(80) NOT NULL,
    `patient_no` VARCHAR(30) NOT NULL,
    `encounter_no` VARCHAR(50) NOT NULL,
    `name` VARCHAR(200) NOT NULL,
    `original_name` VARCHAR(200) NOT NULL,
    `mime` VARCHAR(80) NOT NULL,
    `metadata` JSON NULL,
    `content` LONGBLOB NOT NULL,
    `added_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `added_by` CHAR(36) NOT NULL,
    `deleted_at` DATETIME(3) NULL,

    INDEX `clinical_files_patient_no_encounter_no_idx`(`patient_no`, `encounter_no`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `nurse_assignments` (
    `id` CHAR(36) NOT NULL,
    `nurse_id` CHAR(36) NOT NULL,
    `patient_no` VARCHAR(30) NOT NULL,
    `encounter_no` VARCHAR(50) NOT NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `nurse_assignments_nurse_id_encounter_no_key`(`nurse_id`, `encounter_no`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `nursing_records` (
    `id` CHAR(36) NOT NULL,
    `patient_no` VARCHAR(30) NOT NULL,
    `encounter_no` VARCHAR(50) NOT NULL,
    `kind` VARCHAR(20) NOT NULL,
    `data` JSON NOT NULL,
    `revision` INTEGER NOT NULL DEFAULT 1,
    `recorded_by` CHAR(36) NOT NULL,
    `recorded_name` VARCHAR(120) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `nursing_records_patient_no_encounter_no_kind_idx`(`patient_no`, `encounter_no`, `kind`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `care_orders` (
    `id` CHAR(36) NOT NULL,
    `patient_no` VARCHAR(30) NOT NULL,
    `encounter_no` VARCHAR(50) NOT NULL,
    `kind` VARCHAR(20) NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `instructions` TEXT NOT NULL,
    `dose` VARCHAR(200) NULL,
    `route` VARCHAR(100) NULL,
    `ordered_by` CHAR(36) NOT NULL,
    `ordered_name` VARCHAR(120) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `care_orders_patient_no_encounter_no_idx`(`patient_no`, `encounter_no`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `scheduled_doses` (
    `id` CHAR(36) NOT NULL,
    `order_id` CHAR(36) NOT NULL,
    `scheduled_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `scheduled_doses_order_id_scheduled_at_key`(`order_id`, `scheduled_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `medication_administrations` (
    `id` CHAR(36) NOT NULL,
    `dose_id` CHAR(36) NOT NULL,
    `status` VARCHAR(20) NOT NULL,
    `actual_at` DATETIME(3) NULL,
    `reason` TEXT NOT NULL,
    `remarks` TEXT NOT NULL,
    `recorded_by` CHAR(36) NOT NULL,
    `recorded_name` VARCHAR(120) NOT NULL,
    `revision` INTEGER NOT NULL DEFAULT 1,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `medication_administrations_dose_id_key`(`dose_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `care_requests` (
    `source` JSON NOT NULL,
    `id` CHAR(36) NOT NULL,
    `order_id` VARCHAR(80) NOT NULL,
    `patient_no` VARCHAR(30) NOT NULL,
    `encounter_no` VARCHAR(50) NOT NULL,
    `notes` TEXT NOT NULL,
    `recorded_by` CHAR(36) NOT NULL,
    `recorded_name` VARCHAR(120) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `care_requests_order_id_key`(`order_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `care_events` (
    `id` CHAR(36) NOT NULL,
    `order_id` VARCHAR(80) NOT NULL,
    `patient_no` VARCHAR(30) NOT NULL,
    `encounter_no` VARCHAR(50) NOT NULL,
    `kind` VARCHAR(30) NOT NULL,
    `status` VARCHAR(30) NULL,
    `message` TEXT NOT NULL,
    `recorded_by` CHAR(36) NOT NULL,
    `recorded_name` VARCHAR(120) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `care_events_patient_no_encounter_no_idx`(`patient_no`, `encounter_no`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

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

-- CreateTable
CREATE TABLE `bills` (
    `id` VARCHAR(30) NOT NULL,
    `bill_no` VARCHAR(30) NOT NULL,
    `bill_date` DATE NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `type` VARCHAR(40) NOT NULL,
    `patient_id` VARCHAR(30) NOT NULL,
    `patient_name` VARCHAR(120) NOT NULL,
    `doctor_name` VARCHAR(120) NULL,
    `insurance` BOOLEAN NOT NULL DEFAULT false,
    `insurance_type` VARCHAR(60) NULL,
    `gross` DECIMAL(12, 2) NOT NULL,
    `discount` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `net` DECIMAL(12, 2) NOT NULL,
    `paid` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `status` VARCHAR(20) NOT NULL DEFAULT 'Pending',
    `items` JSON NULL,
    `notes` TEXT NULL,
    `patient_type` VARCHAR(20) NULL,
    `op_ip_number` VARCHAR(30) NULL,
    `grade` VARCHAR(20) NULL,
    `referred_by` VARCHAR(120) NULL,
    `payment_category` VARCHAR(40) NULL,
    `created_by` VARCHAR(120) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `bills_bill_no_key`(`bill_no`),
    INDEX `bills_patient_id_idx`(`patient_id`),
    INDEX `bills_bill_date_idx`(`bill_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `bill_payments` (
    `id` CHAR(36) NOT NULL,
    `receipt_no` VARCHAR(30) NOT NULL,
    `bill_id` VARCHAR(30) NOT NULL,
    `amount` DECIMAL(12, 2) NOT NULL,
    `payment_mode` VARCHAR(30) NOT NULL,
    `payment_date` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `reference` VARCHAR(100) NULL,
    `received_by` VARCHAR(120) NULL,
    `remarks` TEXT NULL,

    UNIQUE INDEX `bill_payments_receipt_no_key`(`receipt_no`),
    INDEX `bill_payments_bill_id_idx`(`bill_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `bill_refunds` (
    `id` VARCHAR(30) NOT NULL,
    `refund_no` VARCHAR(30) NOT NULL,
    `bill_id` VARCHAR(30) NOT NULL,
    `receipt_no` VARCHAR(30) NULL,
    `patient_name` VARCHAR(120) NOT NULL,
    `amount` DECIMAL(12, 2) NOT NULL,
    `reason` VARCHAR(255) NOT NULL,
    `status` VARCHAR(30) NOT NULL DEFAULT 'Pending Approval',
    `submit_to` VARCHAR(80) NULL,
    `original_payment_mode` VARCHAR(30) NULL,
    `original_amount` DECIMAL(12, 2) NULL,
    `remarks` TEXT NULL,
    `review_remarks` TEXT NULL,
    `rejection_reason` TEXT NULL,
    `refund_mode` VARCHAR(30) NULL,
    `transaction_reference` VARCHAR(100) NULL,
    `requested_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `processed_at` DATETIME(3) NULL,
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `bill_refunds_refund_no_key`(`refund_no`),
    INDEX `bill_refunds_bill_id_idx`(`bill_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `credit_bills` (
    `id` CHAR(36) NOT NULL,
    `credit_id` VARCHAR(30) NOT NULL,
    `bill_id` VARCHAR(30) NOT NULL,
    `patient_id` VARCHAR(30) NOT NULL,
    `patient_name` VARCHAR(120) NOT NULL,
    `type` VARCHAR(40) NOT NULL,
    `approved` DECIMAL(12, 2) NOT NULL,
    `settled` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `status` VARCHAR(30) NOT NULL DEFAULT 'Active',
    `due_date` DATE NULL,
    `category` VARCHAR(40) NULL,
    `terms` VARCHAR(40) NULL,
    `reason` VARCHAR(255) NULL,
    `justification` TEXT NULL,
    `request_date` DATE NULL,
    `op_ip_number` VARCHAR(30) NULL,
    `payer` VARCHAR(40) NULL,
    `payer_details` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `credit_bills_credit_id_key`(`credit_id`),
    INDEX `credit_bills_bill_id_idx`(`bill_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `credit_settlements` (
    `id` CHAR(36) NOT NULL,
    `receipt_no` VARCHAR(30) NOT NULL,
    `credit_bill_id` CHAR(36) NOT NULL,
    `amount` DECIMAL(12, 2) NOT NULL,
    `payment_mode` VARCHAR(30) NOT NULL,
    `reference` VARCHAR(100) NULL,
    `remarks` TEXT NULL,
    `received_by` VARCHAR(120) NULL,
    `settled_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `credit_settlements_receipt_no_key`(`receipt_no`),
    INDEX `credit_settlements_credit_bill_id_idx`(`credit_bill_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `billing_day_closes` (
    `id` CHAR(36) NOT NULL,
    `close_date` DATE NOT NULL,
    `closed_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `closed_by` VARCHAR(120) NOT NULL,
    `total_gross` DECIMAL(12, 2) NOT NULL,
    `total_refunds` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `net_collection` DECIMAL(12, 2) NOT NULL,
    `cash_collection` DECIMAL(12, 2) NOT NULL,
    `digital_collection` DECIMAL(12, 2) NOT NULL,
    `receipt_count` INTEGER NOT NULL,
    `remarks` TEXT NULL,

    UNIQUE INDEX `billing_day_closes_close_date_key`(`close_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pricing_prices` (
    `id` CHAR(36) NOT NULL,
    `code` VARCHAR(60) NOT NULL,
    `name` VARCHAR(180) NOT NULL,
    `category` VARCHAR(20) NOT NULL,
    `service_type` VARCHAR(100) NOT NULL DEFAULT '',
    `department` VARCHAR(100) NOT NULL DEFAULT '',
    `specialty` VARCHAR(150) NOT NULL DEFAULT '',
    `unit` VARCHAR(40) NOT NULL DEFAULT '',
    `amount_paise` BIGINT UNSIGNED NOT NULL,
    `effective_from` DATE NULL,
    `effective_to` DATE NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'Active',
    `revision` INTEGER NOT NULL DEFAULT 1,
    `created_by` CHAR(36) NOT NULL,
    `updated_by` CHAR(36) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `pricing_prices_code_key`(`code`),
    INDEX `pricing_prices_category_status_idx`(`category`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pricing_packages` (
    `id` CHAR(36) NOT NULL,
    `code` VARCHAR(60) NOT NULL,
    `name` VARCHAR(180) NOT NULL,
    `price_paise` BIGINT UNSIGNED NOT NULL,
    `valid_from` DATE NOT NULL,
    `valid_to` DATE NOT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'Active',
    `revision` INTEGER NOT NULL DEFAULT 1,
    `created_by` CHAR(36) NOT NULL,
    `updated_by` CHAR(36) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `pricing_packages_code_key`(`code`),
    INDEX `pricing_packages_status_valid_from_valid_to_idx`(`status`, `valid_from`, `valid_to`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pricing_package_services` (
    `package_id` CHAR(36) NOT NULL,
    `price_id` CHAR(36) NOT NULL,
    `position` INTEGER UNSIGNED NOT NULL,

    INDEX `pricing_package_services_price_id_idx`(`price_id`),
    PRIMARY KEY (`package_id`, `price_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pricing_discounts` (
    `id` CHAR(36) NOT NULL,
    `code` VARCHAR(60) NOT NULL,
    `name` VARCHAR(180) NOT NULL,
    `category` VARCHAR(20) NOT NULL,
    `percentage` DECIMAL(5, 2) NOT NULL,
    `valid_from` DATE NOT NULL,
    `valid_to` DATE NOT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'Active',
    `revision` INTEGER NOT NULL DEFAULT 1,
    `created_by` CHAR(36) NOT NULL,
    `updated_by` CHAR(36) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `pricing_discounts_code_key`(`code`),
    INDEX `pricing_discounts_category_status_idx`(`category`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pricing_audits` (
    `id` CHAR(36) NOT NULL,
    `entity_type` VARCHAR(20) NOT NULL,
    `entity_id` CHAR(36) NOT NULL,
    `action` VARCHAR(20) NOT NULL,
    `actor_id` CHAR(36) NOT NULL,
    `snapshot` JSON NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `pricing_audits_entity_type_entity_id_created_at_idx`(`entity_type`, `entity_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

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

-- CreateTable
CREATE TABLE `pharmacy_masters` (
    `id` CHAR(36) NOT NULL,
    `kind` VARCHAR(20) NOT NULL,
    `code` VARCHAR(40) NOT NULL,
    `name` VARCHAR(160) NOT NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `data` JSON NOT NULL,
    `revision` INTEGER NOT NULL DEFAULT 1,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `pharmacy_masters_kind_code_key`(`kind`, `code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pharmacy_purchases` (
    `id` CHAR(36) NOT NULL,
    `number` VARCHAR(40) NOT NULL,
    `supplierId` CHAR(36) NOT NULL,
    `status` VARCHAR(30) NOT NULL DEFAULT 'Draft',
    `data` JSON NOT NULL,
    `totalPaise` INTEGER NOT NULL,
    `revision` INTEGER NOT NULL DEFAULT 1,
    `createdBy` CHAR(36) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `pharmacy_purchases_number_key`(`number`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pharmacy_goods_receipts` (
    `id` CHAR(36) NOT NULL,
    `number` VARCHAR(40) NULL,
    `purchase_id` CHAR(36) NOT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'Draft',
    `data` JSON NOT NULL,
    `revision` INTEGER NOT NULL DEFAULT 1,
    `created_by` CHAR(36) NOT NULL,
    `confirmed_by` CHAR(36) NULL,
    `confirmed_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `pharmacy_goods_receipts_number_key`(`number`),
    INDEX `pharmacy_goods_receipts_purchase_id_status_idx`(`purchase_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pharmacy_discrepancies` (
    `id` CHAR(36) NOT NULL,
    `receipt_id` CHAR(36) NOT NULL,
    `type` VARCHAR(40) NOT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'Pending',
    `data` JSON NOT NULL,
    `revision` INTEGER NOT NULL DEFAULT 1,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `pharmacy_discrepancies_status_created_at_idx`(`status`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pharmacy_invoices` (
    `id` CHAR(36) NOT NULL,
    `purchaseId` CHAR(36) NOT NULL,
    `fileName` VARCHAR(180) NOT NULL,
    `mime` VARCHAR(40) NOT NULL,
    `file` LONGBLOB NOT NULL,
    `hash` CHAR(64) NOT NULL,
    `data` JSON NOT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'Unverified',
    `revision` INTEGER NOT NULL DEFAULT 1,
    `invoiceNumber` VARCHAR(80) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `pharmacy_invoices_purchaseId_hash_key`(`purchaseId`, `hash`),
    UNIQUE INDEX `pharmacy_invoices_purchaseId_invoiceNumber_key`(`purchaseId`, `invoiceNumber`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pharmacy_batches` (
    `id` CHAR(36) NOT NULL,
    `medicineId` CHAR(36) NOT NULL,
    `batch` VARCHAR(60) NOT NULL,
    `quantity` INTEGER NOT NULL,
    `expiry` DATE NOT NULL,
    `source` VARCHAR(160) NOT NULL,

    UNIQUE INDEX `pharmacy_batches_medicineId_batch_key`(`medicineId`, `batch`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pharmacy_audit` (
    `id` CHAR(36) NOT NULL,
    `recordId` CHAR(36) NOT NULL,
    `actorId` CHAR(36) NOT NULL,
    `action` VARCHAR(40) NOT NULL,
    `payload` JSON NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `pharmacy_audit_recordId_createdAt_idx`(`recordId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pharmacy_operations` (
    `id` CHAR(36) NOT NULL,
    `kind` VARCHAR(24) NOT NULL,
    `number` VARCHAR(40) NOT NULL,
    `status` VARCHAR(30) NOT NULL,
    `data` JSON NOT NULL,
    `revision` INTEGER NOT NULL DEFAULT 1,
    `created_by` CHAR(36) NOT NULL,
    `updated_by` CHAR(36) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `pharmacy_operations_number_key`(`number`),
    INDEX `pharmacy_operations_kind_status_updated_at_idx`(`kind`, `status`, `updated_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pharmacy_stock_movements` (
    `id` CHAR(36) NOT NULL,
    `batch_id` CHAR(36) NOT NULL,
    `medicine_id` CHAR(36) NOT NULL,
    `movement` VARCHAR(30) NOT NULL,
    `quantity` INTEGER NOT NULL,
    `reference_id` CHAR(36) NOT NULL,
    `reference_no` VARCHAR(50) NOT NULL,
    `actor_id` CHAR(36) NOT NULL,
    `data` JSON NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `pharmacy_stock_movements_batch_id_created_at_idx`(`batch_id`, `created_at`),
    INDEX `pharmacy_stock_movements_medicine_id_created_at_idx`(`medicine_id`, `created_at`),
    INDEX `pharmacy_stock_movements_movement_created_at_idx`(`movement`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_vendors` (
    `id` CHAR(36) NOT NULL,
    `code` VARCHAR(20) NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `vendor_type` VARCHAR(40) NOT NULL DEFAULT '',
    `description` VARCHAR(300) NOT NULL DEFAULT '',
    `contact_person` VARCHAR(120) NOT NULL DEFAULT '',
    `phone` VARCHAR(15) NOT NULL DEFAULT '',
    `alt_phone` VARCHAR(15) NOT NULL DEFAULT '',
    `email` VARCHAR(150) NOT NULL DEFAULT '',
    `website` VARCHAR(150) NOT NULL DEFAULT '',
    `address_line1` VARCHAR(200) NOT NULL DEFAULT '',
    `address_line2` VARCHAR(200) NOT NULL DEFAULT '',
    `city` VARCHAR(80) NOT NULL DEFAULT '',
    `state` VARCHAR(60) NOT NULL DEFAULT '',
    `postal_code` VARCHAR(10) NOT NULL DEFAULT '',
    `country` VARCHAR(60) NOT NULL DEFAULT 'India',
    `gstin` VARCHAR(15) NOT NULL DEFAULT '',
    `pan` VARCHAR(10) NOT NULL DEFAULT '',
    `payment_terms` VARCHAR(40) NOT NULL DEFAULT 'Not configured',
    `remarks` VARCHAR(300) NOT NULL DEFAULT '',
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_by` VARCHAR(120) NOT NULL DEFAULT '',
    `updated_by` VARCHAR(120) NOT NULL DEFAULT '',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `cs_vendors_code_key`(`code`),
    UNIQUE INDEX `cs_vendors_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_locations` (
    `id` CHAR(36) NOT NULL,
    `code` VARCHAR(20) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `store` VARCHAR(100) NOT NULL,
    `location_type` VARCHAR(40) NOT NULL DEFAULT 'Storage Room',
    `description` VARCHAR(300) NOT NULL DEFAULT '',
    `building` VARCHAR(60) NOT NULL DEFAULT '',
    `floor` VARCHAR(30) NOT NULL DEFAULT '',
    `room` VARCHAR(60) NOT NULL DEFAULT '',
    `notes` VARCHAR(300) NOT NULL DEFAULT '',
    `parent_code` VARCHAR(20) NOT NULL DEFAULT '',
    `storage_conditions` VARCHAR(200) NOT NULL DEFAULT '',
    `restrictions` VARCHAR(200) NOT NULL DEFAULT '',
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_by` VARCHAR(120) NOT NULL DEFAULT '',
    `updated_by` VARCHAR(120) NOT NULL DEFAULT '',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `cs_locations_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_items` (
    `id` CHAR(36) NOT NULL,
    `code` VARCHAR(20) NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `category` VARCHAR(60) NOT NULL,
    `unit` VARCHAR(30) NOT NULL,
    `minimum_stock` INTEGER UNSIGNED NOT NULL,
    `reorder_level` INTEGER UNSIGNED NOT NULL,
    `location` VARCHAR(100) NOT NULL,
    `batch_tracked` BOOLEAN NOT NULL,
    `stock_without_batch` INTEGER UNSIGNED NOT NULL DEFAULT 0,
    `item_type` VARCHAR(40) NOT NULL DEFAULT 'Medical Consumable',
    `manufacturer` VARCHAR(150) NOT NULL DEFAULT '',
    `description` VARCHAR(300) NOT NULL DEFAULT '',
    `storage_conditions` VARCHAR(200) NOT NULL DEFAULT '',
    `hsn_code` VARCHAR(20) NOT NULL DEFAULT '',
    `tax_pct` DECIMAL(5, 2) NULL,
    `purchase_unit` VARCHAR(30) NULL,
    `expiry_tracked` BOOLEAN NOT NULL DEFAULT false,
    `preferred_vendor` VARCHAR(150) NULL,
    `maximum_stock` INTEGER UNSIGNED NULL,
    `remarks` VARCHAR(300) NOT NULL DEFAULT '',
    `created_by` VARCHAR(120) NOT NULL DEFAULT '',
    `updated_by` VARCHAR(120) NOT NULL DEFAULT '',
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `cs_items_code_key`(`code`),
    INDEX `cs_items_category_idx`(`category`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_batches` (
    `id` CHAR(36) NOT NULL,
    `item_id` CHAR(36) NOT NULL,
    `batch_no` VARCHAR(40) NOT NULL,
    `received_qty` INTEGER UNSIGNED NOT NULL,
    `accepted_qty` INTEGER UNSIGNED NOT NULL,
    `available_qty` INTEGER UNSIGNED NOT NULL,
    `expiry_date` DATE NOT NULL,
    `manufactured_date` DATE NULL,
    `supplier` VARCHAR(150) NOT NULL,
    `grn_no` VARCHAR(30) NOT NULL,
    `grn_posted_date` DATE NULL,
    `location` VARCHAR(100) NOT NULL,
    `blocked` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `cs_batches_expiry_date_idx`(`expiry_date`),
    UNIQUE INDEX `cs_batches_item_id_batch_no_key`(`item_id`, `batch_no`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_movements` (
    `id` CHAR(36) NOT NULL,
    `ref_key` VARCHAR(80) NOT NULL,
    `movement_no` VARCHAR(30) NOT NULL,
    `item_id` CHAR(36) NOT NULL,
    `moved_at` DATETIME(0) NOT NULL,
    `type` VARCHAR(30) NOT NULL,
    `reference` VARCHAR(40) NOT NULL,
    `qty_in` INTEGER UNSIGNED NOT NULL,
    `qty_out` INTEGER UNSIGNED NOT NULL,
    `balance` INTEGER NOT NULL,
    `performed_by` VARCHAR(120) NOT NULL,
    `source` VARCHAR(255) NOT NULL,
    `remarks` VARCHAR(500) NOT NULL,
    `batch_no` VARCHAR(40) NULL,
    `expiry_date` DATE NULL,
    `location` VARCHAR(100) NULL,
    `source_ref` VARCHAR(80) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `cs_movements_ref_key_key`(`ref_key`),
    UNIQUE INDEX `cs_movements_movement_no_key`(`movement_no`),
    INDEX `cs_movements_item_id_moved_at_idx`(`item_id`, `moved_at`),
    INDEX `cs_movements_reference_idx`(`reference`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_activity` (
    `id` CHAR(36) NOT NULL,
    `entity_type` VARCHAR(20) NOT NULL,
    `entity_no` VARCHAR(30) NOT NULL,
    `position` INTEGER UNSIGNED NOT NULL,
    `at` DATETIME(0) NOT NULL,
    `activity` VARCHAR(80) NOT NULL,
    `staff` VARCHAR(120) NOT NULL,
    `details` VARCHAR(500) NOT NULL,
    `actor_id` CHAR(36) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `cs_activity_entity_type_entity_no_position_idx`(`entity_type`, `entity_no`, `position`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_indents` (
    `id` CHAR(36) NOT NULL,
    `indent_no` VARCHAR(30) NOT NULL,
    `indent_date` DATE NOT NULL,
    `department` VARCHAR(100) NOT NULL,
    `requested_by` VARCHAR(120) NOT NULL,
    `priority` VARCHAR(20) NOT NULL,
    `required_by` DATE NOT NULL,
    `status` VARCHAR(30) NOT NULL,
    `purpose` VARCHAR(500) NOT NULL,
    `linked_issue` VARCHAR(120) NULL,
    `created_by` CHAR(36) NULL,
    `updated_by` CHAR(36) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `cs_indents_indent_no_key`(`indent_no`),
    INDEX `cs_indents_status_indent_date_idx`(`status`, `indent_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_indent_items` (
    `id` CHAR(36) NOT NULL,
    `indent_id` CHAR(36) NOT NULL,
    `position` INTEGER UNSIGNED NOT NULL,
    `item_id` CHAR(36) NOT NULL,
    `requested_qty` INTEGER UNSIGNED NOT NULL,
    `approved_qty` INTEGER UNSIGNED NULL,
    `issued_qty` INTEGER UNSIGNED NULL,
    `remarks` VARCHAR(200) NOT NULL,

    UNIQUE INDEX `cs_indent_items_indent_id_item_id_key`(`indent_id`, `item_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_purchase_requests` (
    `id` CHAR(36) NOT NULL,
    `pr_no` VARCHAR(30) NOT NULL,
    `request_date` DATE NOT NULL,
    `required_by` DATE NOT NULL,
    `requested_by` VARCHAR(120) NOT NULL,
    `priority` VARCHAR(20) NOT NULL,
    `source` VARCHAR(40) NOT NULL,
    `remarks` VARCHAR(500) NOT NULL,
    `status` VARCHAR(30) NOT NULL,
    `review` VARCHAR(200) NULL,
    `linked_po_no` VARCHAR(30) NULL,
    `created_by` CHAR(36) NULL,
    `updated_by` CHAR(36) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `cs_purchase_requests_pr_no_key`(`pr_no`),
    INDEX `cs_purchase_requests_status_request_date_idx`(`status`, `request_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_purchase_request_items` (
    `id` CHAR(36) NOT NULL,
    `pr_id` CHAR(36) NOT NULL,
    `position` INTEGER UNSIGNED NOT NULL,
    `item_id` CHAR(36) NOT NULL,
    `requested_qty` INTEGER UNSIGNED NOT NULL,
    `approved_qty` INTEGER UNSIGNED NULL,
    `unit_cost` DECIMAL(12, 2) NULL,
    `remarks` VARCHAR(200) NOT NULL,

    UNIQUE INDEX `cs_purchase_request_items_pr_id_item_id_key`(`pr_id`, `item_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_purchase_orders` (
    `id` CHAR(36) NOT NULL,
    `po_no` VARCHAR(30) NOT NULL,
    `po_date` DATE NOT NULL,
    `vendor_id` CHAR(36) NOT NULL,
    `linked_pr_no` VARCHAR(30) NULL,
    `expected_date` DATE NOT NULL,
    `location` VARCHAR(100) NOT NULL,
    `payment_terms` VARCHAR(120) NOT NULL,
    `notes` VARCHAR(500) NOT NULL,
    `status` VARCHAR(30) NOT NULL,
    `created_by` CHAR(36) NULL,
    `updated_by` CHAR(36) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `cs_purchase_orders_po_no_key`(`po_no`),
    INDEX `cs_purchase_orders_status_po_date_idx`(`status`, `po_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_purchase_order_items` (
    `id` CHAR(36) NOT NULL,
    `po_id` CHAR(36) NOT NULL,
    `position` INTEGER UNSIGNED NOT NULL,
    `item_id` CHAR(36) NOT NULL,
    `ordered_qty` INTEGER UNSIGNED NOT NULL,
    `unit_price` DECIMAL(12, 2) NOT NULL,
    `discount` DECIMAL(12, 2) NOT NULL,
    `tax_pct` DECIMAL(5, 2) NOT NULL,

    UNIQUE INDEX `cs_purchase_order_items_po_id_item_id_key`(`po_id`, `item_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_grns` (
    `id` CHAR(36) NOT NULL,
    `grn_no` VARCHAR(30) NOT NULL,
    `receipt_type` VARCHAR(20) NOT NULL,
    `received_at` DATETIME(0) NOT NULL,
    `po_id` CHAR(36) NULL,
    `vendor_id` CHAR(36) NOT NULL,
    `store` VARCHAR(100) NOT NULL,
    `location` VARCHAR(100) NOT NULL,
    `challan_no` VARCHAR(40) NOT NULL,
    `challan_date` DATE NULL,
    `invoice_no` VARCHAR(40) NOT NULL,
    `invoice_date` DATE NULL,
    `received_by` VARCHAR(120) NOT NULL,
    `recorded_at` DATETIME(0) NOT NULL,
    `document_name` VARCHAR(200) NULL,
    `remarks` VARCHAR(500) NOT NULL,
    `direct_reason` VARCHAR(60) NULL,
    `auth_ref` VARCHAR(120) NULL,
    `auth_docs` VARCHAR(200) NULL,
    `status` VARCHAR(30) NOT NULL,
    `verification_remarks` VARCHAR(500) NOT NULL,
    `qty_check` VARCHAR(40) NOT NULL,
    `policy_check` VARCHAR(40) NOT NULL,
    `verified_by` VARCHAR(120) NULL,
    `verified_at` DATETIME(0) NULL,
    `posted_by` VARCHAR(120) NULL,
    `posted_at` DATETIME(0) NULL,
    `applied_to_stock` BOOLEAN NOT NULL DEFAULT false,
    `created_by` CHAR(36) NULL,
    `updated_by` CHAR(36) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `cs_grns_grn_no_key`(`grn_no`),
    INDEX `cs_grns_status_received_at_idx`(`status`, `received_at`),
    INDEX `cs_grns_po_id_idx`(`po_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_grn_lines` (
    `id` CHAR(36) NOT NULL,
    `grn_id` CHAR(36) NOT NULL,
    `position` INTEGER UNSIGNED NOT NULL,
    `item_id` CHAR(36) NOT NULL,
    `batch_no` VARCHAR(40) NOT NULL,
    `delivered_qty` INTEGER UNSIGNED NOT NULL,
    `free_qty` INTEGER UNSIGNED NOT NULL,
    `mfg_date` DATE NULL,
    `expiry_date` DATE NULL,
    `storage` VARCHAR(40) NOT NULL,
    `remarks` VARCHAR(200) NOT NULL,
    `rate` DECIMAL(12, 2) NULL,
    `accepted_qty` INTEGER UNSIGNED NULL,
    `rejected_qty` INTEGER UNSIGNED NULL,
    `quarantined_qty` INTEGER UNSIGNED NULL,
    `notes` VARCHAR(300) NOT NULL,

    INDEX `cs_grn_lines_grn_id_position_idx`(`grn_id`, `position`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_stock_issues` (
    `id` CHAR(36) NOT NULL,
    `issue_no` VARCHAR(30) NOT NULL,
    `indent_id` CHAR(36) NOT NULL,
    `department` VARCHAR(100) NOT NULL,
    `requested_by` VARCHAR(120) NOT NULL,
    `issue_date` DATE NOT NULL,
    `issue_time` VARCHAR(5) NOT NULL,
    `issued_by` VARCHAR(120) NOT NULL,
    `status` VARCHAR(30) NOT NULL,
    `remarks` VARCHAR(500) NOT NULL,
    `applied_to_stock` BOOLEAN NOT NULL DEFAULT false,
    `created_by` CHAR(36) NULL,
    `updated_by` CHAR(36) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `cs_stock_issues_issue_no_key`(`issue_no`),
    INDEX `cs_stock_issues_status_issue_date_idx`(`status`, `issue_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_stock_issue_lines` (
    `id` CHAR(36) NOT NULL,
    `issue_id` CHAR(36) NOT NULL,
    `position` INTEGER UNSIGNED NOT NULL,
    `item_id` CHAR(36) NOT NULL,
    `batch_no` VARCHAR(40) NOT NULL,
    `qty` INTEGER UNSIGNED NOT NULL,
    `approved_qty` INTEGER UNSIGNED NULL,
    `previous_qty` INTEGER UNSIGNED NULL,

    INDEX `cs_stock_issue_lines_issue_id_position_idx`(`issue_id`, `position`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_issue_returns` (
    `id` CHAR(36) NOT NULL,
    `return_no` VARCHAR(30) NOT NULL,
    `issue_id` CHAR(36) NOT NULL,
    `department` VARCHAR(100) NOT NULL,
    `return_date` DATE NOT NULL,
    `return_time` VARCHAR(5) NOT NULL,
    `returned_by` VARCHAR(120) NOT NULL,
    `received_by` VARCHAR(120) NOT NULL,
    `status` VARCHAR(30) NOT NULL,
    `remarks` VARCHAR(500) NOT NULL,
    `verification_notes` VARCHAR(500) NOT NULL,
    `decision` VARCHAR(30) NULL,
    `verified_by` VARCHAR(120) NULL,
    `verified_at` DATETIME(0) NULL,
    `applied_to_stock` BOOLEAN NOT NULL DEFAULT false,
    `created_by` CHAR(36) NULL,
    `updated_by` CHAR(36) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `cs_issue_returns_return_no_key`(`return_no`),
    INDEX `cs_issue_returns_status_return_date_idx`(`status`, `return_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_issue_return_lines` (
    `id` CHAR(36) NOT NULL,
    `return_id` CHAR(36) NOT NULL,
    `position` INTEGER UNSIGNED NOT NULL,
    `item_id` CHAR(36) NOT NULL,
    `batch_no` VARCHAR(40) NOT NULL,
    `qty` INTEGER UNSIGNED NOT NULL,

    INDEX `cs_issue_return_lines_return_id_position_idx`(`return_id`, `position`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_issue_return_allocations` (
    `id` CHAR(36) NOT NULL,
    `line_id` CHAR(36) NOT NULL,
    `position` INTEGER UNSIGNED NOT NULL,
    `condition` VARCHAR(20) NOT NULL,
    `qty` INTEGER UNSIGNED NOT NULL,
    `reason` VARCHAR(120) NOT NULL,
    `remarks` VARCHAR(200) NOT NULL,

    INDEX `cs_issue_return_allocations_line_id_position_idx`(`line_id`, `position`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_adjustments` (
    `id` CHAR(36) NOT NULL,
    `adjustment_no` VARCHAR(30) NOT NULL,
    `adjustment_date` DATE NOT NULL,
    `location` VARCHAR(100) NOT NULL,
    `item_id` CHAR(36) NOT NULL,
    `batch_no` VARCHAR(40) NOT NULL,
    `system_stock` INTEGER UNSIGNED NOT NULL,
    `physical_count` INTEGER UNSIGNED NOT NULL,
    `reason` VARCHAR(40) NOT NULL,
    `remarks` VARCHAR(500) NOT NULL,
    `evidence` VARCHAR(200) NULL,
    `requested_by` VARCHAR(120) NOT NULL,
    `requested_by_id` CHAR(36) NULL,
    `status` VARCHAR(30) NOT NULL,
    `posted` BOOLEAN NOT NULL DEFAULT false,
    `approved_by` VARCHAR(120) NULL,
    `approved_at` DATETIME(0) NULL,
    `posted_by` VARCHAR(120) NULL,
    `posted_at` DATETIME(0) NULL,
    `review_remarks` VARCHAR(300) NOT NULL,
    `rejection_reason` VARCHAR(200) NOT NULL,
    `applied_to_stock` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `cs_adjustments_adjustment_no_key`(`adjustment_no`),
    INDEX `cs_adjustments_status_adjustment_date_idx`(`status`, `adjustment_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_categories` (
    `id` CHAR(36) NOT NULL,
    `code` VARCHAR(20) NOT NULL,
    `name` VARCHAR(60) NOT NULL,
    `description` VARCHAR(300) NOT NULL DEFAULT '',
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_by` VARCHAR(120) NOT NULL DEFAULT '',
    `updated_by` VARCHAR(120) NOT NULL DEFAULT '',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `cs_categories_code_key`(`code`),
    UNIQUE INDEX `cs_categories_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `admin_records` (
    `id` VARCHAR(64) NOT NULL,
    `kind` VARCHAR(40) NOT NULL,
    `data` JSON NOT NULL,
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `admin_records_kind_idx`(`kind`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `follow_up_notes` (
    `id` CHAR(36) NOT NULL,
    `follow_up_id` CHAR(36) NOT NULL,
    `text` VARCHAR(2000) NOT NULL,
    `recorded_by` VARCHAR(120) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `follow_up_notes_follow_up_id_created_at_idx`(`follow_up_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `follow_up_reminders` (
    `id` CHAR(36) NOT NULL,
    `follow_up_id` CHAR(36) NOT NULL,
    `channel` ENUM('SMS', 'WHATSAPP', 'VOICE_CALL', 'EMAIL') NOT NULL,
    `message` VARCHAR(480) NOT NULL,
    `status` ENUM('DRAFT_APPROVED', 'SENT') NOT NULL,
    `recorded_by` VARCHAR(120) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `follow_up_reminders_follow_up_id_created_at_idx`(`follow_up_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `follow_up_tasks` (
    `id` CHAR(36) NOT NULL,
    `follow_up_id` CHAR(36) NOT NULL,
    `assigned_to` VARCHAR(120) NOT NULL,
    `due_date` DATE NOT NULL,
    `priority` ENUM('HIGH', 'MEDIUM', 'LOW') NOT NULL,
    `status` ENUM('OPEN', 'IN_PROGRESS', 'COMPLETED') NOT NULL,
    `description` VARCHAR(1000) NULL,
    `updated_by` VARCHAR(120) NOT NULL,
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `follow_up_tasks_follow_up_id_key`(`follow_up_id`),
    PRIMARY KEY (`id`)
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

-- AddForeignKey
ALTER TABLE `account_sessions` ADD CONSTRAINT `account_sessions_account_id_fkey` FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `scheduled_doses` ADD CONSTRAINT `scheduled_doses_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `care_orders`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `medication_administrations` ADD CONSTRAINT `medication_administrations_dose_id_fkey` FOREIGN KEY (`dose_id`) REFERENCES `scheduled_doses`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `bill_payments` ADD CONSTRAINT `bill_payments_bill_id_fkey` FOREIGN KEY (`bill_id`) REFERENCES `bills`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `bill_refunds` ADD CONSTRAINT `bill_refunds_bill_id_fkey` FOREIGN KEY (`bill_id`) REFERENCES `bills`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `credit_settlements` ADD CONSTRAINT `credit_settlements_credit_bill_id_fkey` FOREIGN KEY (`credit_bill_id`) REFERENCES `credit_bills`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pricing_package_services` ADD CONSTRAINT `pricing_package_services_package_id_fkey` FOREIGN KEY (`package_id`) REFERENCES `pricing_packages`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pricing_package_services` ADD CONSTRAINT `pricing_package_services_price_id_fkey` FOREIGN KEY (`price_id`) REFERENCES `pricing_prices`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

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

-- AddForeignKey
ALTER TABLE `pharmacy_purchases` ADD CONSTRAINT `pharmacy_purchases_supplierId_fkey` FOREIGN KEY (`supplierId`) REFERENCES `pharmacy_masters`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pharmacy_goods_receipts` ADD CONSTRAINT `pharmacy_goods_receipts_purchase_id_fkey` FOREIGN KEY (`purchase_id`) REFERENCES `pharmacy_purchases`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pharmacy_discrepancies` ADD CONSTRAINT `pharmacy_discrepancies_receipt_id_fkey` FOREIGN KEY (`receipt_id`) REFERENCES `pharmacy_goods_receipts`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pharmacy_invoices` ADD CONSTRAINT `pharmacy_invoices_purchaseId_fkey` FOREIGN KEY (`purchaseId`) REFERENCES `pharmacy_purchases`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pharmacy_batches` ADD CONSTRAINT `pharmacy_batches_medicineId_fkey` FOREIGN KEY (`medicineId`) REFERENCES `pharmacy_masters`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_batches` ADD CONSTRAINT `cs_batches_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `cs_items`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_movements` ADD CONSTRAINT `cs_movements_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `cs_items`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_indent_items` ADD CONSTRAINT `cs_indent_items_indent_id_fkey` FOREIGN KEY (`indent_id`) REFERENCES `cs_indents`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_indent_items` ADD CONSTRAINT `cs_indent_items_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `cs_items`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_purchase_request_items` ADD CONSTRAINT `cs_purchase_request_items_pr_id_fkey` FOREIGN KEY (`pr_id`) REFERENCES `cs_purchase_requests`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_purchase_request_items` ADD CONSTRAINT `cs_purchase_request_items_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `cs_items`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_purchase_orders` ADD CONSTRAINT `cs_purchase_orders_vendor_id_fkey` FOREIGN KEY (`vendor_id`) REFERENCES `cs_vendors`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_purchase_order_items` ADD CONSTRAINT `cs_purchase_order_items_po_id_fkey` FOREIGN KEY (`po_id`) REFERENCES `cs_purchase_orders`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_purchase_order_items` ADD CONSTRAINT `cs_purchase_order_items_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `cs_items`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_grns` ADD CONSTRAINT `cs_grns_po_id_fkey` FOREIGN KEY (`po_id`) REFERENCES `cs_purchase_orders`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_grns` ADD CONSTRAINT `cs_grns_vendor_id_fkey` FOREIGN KEY (`vendor_id`) REFERENCES `cs_vendors`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_grn_lines` ADD CONSTRAINT `cs_grn_lines_grn_id_fkey` FOREIGN KEY (`grn_id`) REFERENCES `cs_grns`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_grn_lines` ADD CONSTRAINT `cs_grn_lines_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `cs_items`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_stock_issues` ADD CONSTRAINT `cs_stock_issues_indent_id_fkey` FOREIGN KEY (`indent_id`) REFERENCES `cs_indents`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_stock_issue_lines` ADD CONSTRAINT `cs_stock_issue_lines_issue_id_fkey` FOREIGN KEY (`issue_id`) REFERENCES `cs_stock_issues`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_stock_issue_lines` ADD CONSTRAINT `cs_stock_issue_lines_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `cs_items`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_issue_returns` ADD CONSTRAINT `cs_issue_returns_issue_id_fkey` FOREIGN KEY (`issue_id`) REFERENCES `cs_stock_issues`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_issue_return_lines` ADD CONSTRAINT `cs_issue_return_lines_return_id_fkey` FOREIGN KEY (`return_id`) REFERENCES `cs_issue_returns`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_issue_return_lines` ADD CONSTRAINT `cs_issue_return_lines_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `cs_items`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_issue_return_allocations` ADD CONSTRAINT `cs_issue_return_allocations_line_id_fkey` FOREIGN KEY (`line_id`) REFERENCES `cs_issue_return_lines`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_adjustments` ADD CONSTRAINT `cs_adjustments_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `cs_items`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `follow_up_notes` ADD CONSTRAINT `follow_up_notes_follow_up_id_fkey` FOREIGN KEY (`follow_up_id`) REFERENCES `follow_ups`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `follow_up_reminders` ADD CONSTRAINT `follow_up_reminders_follow_up_id_fkey` FOREIGN KEY (`follow_up_id`) REFERENCES `follow_ups`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `follow_up_tasks` ADD CONSTRAINT `follow_up_tasks_follow_up_id_fkey` FOREIGN KEY (`follow_up_id`) REFERENCES `follow_ups`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
