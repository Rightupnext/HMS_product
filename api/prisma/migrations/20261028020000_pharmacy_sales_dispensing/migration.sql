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
  UNIQUE INDEX `pharmacy_operations_number_key` (`number`),
  INDEX `pharmacy_operations_kind_status_updated_at_idx` (`kind`, `status`, `updated_at`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
