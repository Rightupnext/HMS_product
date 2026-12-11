-- AlterTable
ALTER TABLE `cs_items` ADD COLUMN `created_by` VARCHAR(120) NOT NULL DEFAULT '',
    ADD COLUMN `description` VARCHAR(300) NOT NULL DEFAULT '',
    ADD COLUMN `expiry_tracked` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `hsn_code` VARCHAR(20) NOT NULL DEFAULT '',
    ADD COLUMN `item_type` VARCHAR(40) NOT NULL DEFAULT 'Medical Consumable',
    ADD COLUMN `manufacturer` VARCHAR(150) NOT NULL DEFAULT '',
    ADD COLUMN `maximum_stock` INTEGER UNSIGNED NULL,
    ADD COLUMN `preferred_vendor` VARCHAR(150) NULL,
    ADD COLUMN `purchase_unit` VARCHAR(30) NULL,
    ADD COLUMN `remarks` VARCHAR(300) NOT NULL DEFAULT '',
    ADD COLUMN `storage_conditions` VARCHAR(200) NOT NULL DEFAULT '',
    ADD COLUMN `tax_pct` DECIMAL(5, 2) NULL,
    ADD COLUMN `updated_by` VARCHAR(120) NOT NULL DEFAULT '';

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

