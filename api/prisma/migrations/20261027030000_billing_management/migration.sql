-- CreateTable
CREATE TABLE `bills` (
    `id` VARCHAR(30) NOT NULL,
    `bill_no` VARCHAR(30) NOT NULL,
    `bill_date` DATE NOT NULL DEFAULT (CURRENT_DATE),
    `type` VARCHAR(40) NOT NULL,
    `patient_id` VARCHAR(30) NOT NULL,
    `patient_name` VARCHAR(120) NOT NULL,
    `doctor_name` VARCHAR(120) NULL,
    `insurance` BOOLEAN NOT NULL DEFAULT false,
    `insurance_type` VARCHAR(60) NULL,
    `gross` DECIMAL(12, 2) NOT NULL,
    `discount` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `net` DECIMAL(12, 2) NOT NULL,
    `paid` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `status` VARCHAR(20) NOT NULL DEFAULT 'Pending',
    `items` JSON NULL,
    `notes` TEXT NULL,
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
    `settled` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `status` VARCHAR(30) NOT NULL DEFAULT 'Active',
    `due_date` DATE NULL,
    `category` VARCHAR(40) NULL,
    `terms` VARCHAR(40) NULL,
    `reason` VARCHAR(255) NULL,
    `justification` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `credit_bills_credit_id_key`(`credit_id`),
    INDEX `credit_bills_bill_id_idx`(`bill_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `billing_day_closes` (
    `id` CHAR(36) NOT NULL,
    `close_date` DATE NOT NULL,
    `closed_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `closed_by` VARCHAR(120) NOT NULL,
    `total_gross` DECIMAL(12, 2) NOT NULL,
    `total_refunds` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `net_collection` DECIMAL(12, 2) NOT NULL,
    `cash_collection` DECIMAL(12, 2) NOT NULL,
    `digital_collection` DECIMAL(12, 2) NOT NULL,
    `receipt_count` INTEGER NOT NULL,
    `remarks` TEXT NULL,

    UNIQUE INDEX `billing_day_closes_close_date_key`(`close_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `bill_payments` ADD CONSTRAINT `bill_payments_bill_id_fkey` FOREIGN KEY (`bill_id`) REFERENCES `bills`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `bill_refunds` ADD CONSTRAINT `bill_refunds_bill_id_fkey` FOREIGN KEY (`bill_id`) REFERENCES `bills`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

