CREATE TABLE `admin_records` (
 `id` VARCHAR(64) NOT NULL,
 `kind` VARCHAR(40) NOT NULL,
 `data` JSON NOT NULL,
 `updated_at` DATETIME(3) NOT NULL,
 INDEX `admin_records_kind_idx` (`kind`),
 PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
