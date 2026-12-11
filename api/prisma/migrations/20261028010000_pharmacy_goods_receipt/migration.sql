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
    INDEX `pharmacy_goods_receipts_purchaseId_status_idx`(`purchase_id`, `status`),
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

    INDEX `pharmacy_discrepancies_status_createdAt_idx`(`status`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `pharmacy_goods_receipts` ADD CONSTRAINT `pharmacy_goods_receipts_purchase_id_fkey` FOREIGN KEY (`purchase_id`) REFERENCES `pharmacy_purchases`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pharmacy_discrepancies` ADD CONSTRAINT `pharmacy_discrepancies_receipt_id_fkey` FOREIGN KEY (`receipt_id`) REFERENCES `pharmacy_goods_receipts`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
