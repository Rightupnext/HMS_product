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

-- AddForeignKey
ALTER TABLE `pricing_package_services` ADD CONSTRAINT `pricing_package_services_package_id_fkey` FOREIGN KEY (`package_id`) REFERENCES `pricing_packages`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pricing_package_services` ADD CONSTRAINT `pricing_package_services_price_id_fkey` FOREIGN KEY (`price_id`) REFERENCES `pricing_prices`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
