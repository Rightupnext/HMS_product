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

-- AddForeignKey
ALTER TABLE `scheduled_doses` ADD CONSTRAINT `scheduled_doses_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `care_orders`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `medication_administrations` ADD CONSTRAINT `medication_administrations_dose_id_fkey` FOREIGN KEY (`dose_id`) REFERENCES `scheduled_doses`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
