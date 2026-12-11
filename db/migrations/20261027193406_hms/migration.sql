-- DropForeignKey (conditional: skip if already removed by a prior partial run)
SET @fk_exists = (SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS WHERE CONSTRAINT_SCHEMA=DATABASE() AND TABLE_NAME='account_sessions' AND CONSTRAINT_NAME='account_sessions_account_fk' AND CONSTRAINT_TYPE='FOREIGN KEY');
SET @sql = IF(@fk_exists>0, 'ALTER TABLE `account_sessions` DROP FOREIGN KEY `account_sessions_account_fk`', 'SELECT 1');
PREPARE _stmt FROM @sql; EXECUTE _stmt; DEALLOCATE PREPARE _stmt;

-- DropIndex (conditional)
SET @idx_exists = (SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='account_sessions' AND INDEX_NAME='account_sessions_account_fk');
SET @sql2 = IF(@idx_exists>0, 'DROP INDEX `account_sessions_account_fk` ON `account_sessions`', 'SELECT 1');
PREPARE _stmt2 FROM @sql2; EXECUTE _stmt2; DEALLOCATE PREPARE _stmt2;

-- AlterTable
ALTER TABLE `bills` MODIFY `bill_date` DATE NOT NULL DEFAULT (CURRENT_DATE);

-- AddForeignKey
ALTER TABLE `account_sessions` ADD CONSTRAINT `account_sessions_account_id_fkey` FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- RenameIndex
ALTER TABLE `account_sessions` RENAME INDEX `token_hash` TO `account_sessions_token_hash_key`;

-- RenameIndex
ALTER TABLE `accounts` RENAME INDEX `email` TO `accounts_email_key`;
