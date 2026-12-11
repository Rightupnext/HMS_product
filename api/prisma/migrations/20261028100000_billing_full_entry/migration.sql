-- AlterTable
ALTER TABLE `bills` ADD COLUMN `patient_type` VARCHAR(20) NULL,
    ADD COLUMN `op_ip_number` VARCHAR(30) NULL,
    ADD COLUMN `grade` VARCHAR(20) NULL,
    ADD COLUMN `referred_by` VARCHAR(120) NULL,
    ADD COLUMN `payment_category` VARCHAR(40) NULL,
    ADD COLUMN `created_by` VARCHAR(120) NULL;

-- AlterTable
ALTER TABLE `bill_refunds` ADD COLUMN `original_payment_mode` VARCHAR(30) NULL,
    ADD COLUMN `original_amount` DECIMAL(12, 2) NULL;

-- AlterTable
ALTER TABLE `credit_bills` ADD COLUMN `request_date` DATE NULL,
    ADD COLUMN `op_ip_number` VARCHAR(30) NULL,
    ADD COLUMN `payer` VARCHAR(40) NULL,
    ADD COLUMN `payer_details` VARCHAR(255) NULL;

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

-- AddForeignKey
ALTER TABLE `credit_settlements` ADD CONSTRAINT `credit_settlements_credit_bill_id_fkey` FOREIGN KEY (`credit_bill_id`) REFERENCES `credit_bills`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
