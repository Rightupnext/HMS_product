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
  INDEX `pharmacy_stock_movements_batch_id_created_at_idx` (`batch_id`, `created_at`),
  INDEX `pharmacy_stock_movements_medicine_id_created_at_idx` (`medicine_id`, `created_at`),
  INDEX `pharmacy_stock_movements_movement_created_at_idx` (`movement`, `created_at`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
