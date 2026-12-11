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

-- AddForeignKey
ALTER TABLE `pharmacy_purchases` ADD CONSTRAINT `pharmacy_purchases_supplierId_fkey` FOREIGN KEY (`supplierId`) REFERENCES `pharmacy_masters`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pharmacy_invoices` ADD CONSTRAINT `pharmacy_invoices_purchaseId_fkey` FOREIGN KEY (`purchaseId`) REFERENCES `pharmacy_purchases`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pharmacy_batches` ADD CONSTRAINT `pharmacy_batches_medicineId_fkey` FOREIGN KEY (`medicineId`) REFERENCES `pharmacy_masters`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
