-- AlterTable
ALTER TABLE `follow_ups` ADD COLUMN `priority` ENUM('HIGH', 'MEDIUM', 'LOW') NULL,
    ADD COLUMN `outreach_status` ENUM('PENDING', 'CONTACTED', 'NOT_REACHABLE', 'CONFIRMED') NOT NULL DEFAULT 'PENDING';

-- CreateTable
CREATE TABLE `follow_up_notes` (
    `id` CHAR(36) NOT NULL,
    `follow_up_id` CHAR(36) NOT NULL,
    `text` VARCHAR(2000) NOT NULL,
    `recorded_by` VARCHAR(120) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `follow_up_notes_follow_up_id_created_at_idx`(`follow_up_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `follow_up_reminders` (
    `id` CHAR(36) NOT NULL,
    `follow_up_id` CHAR(36) NOT NULL,
    `channel` ENUM('SMS', 'WHATSAPP', 'VOICE_CALL', 'EMAIL') NOT NULL,
    `message` VARCHAR(480) NOT NULL,
    `status` ENUM('DRAFT_APPROVED', 'SENT') NOT NULL,
    `recorded_by` VARCHAR(120) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `follow_up_reminders_follow_up_id_created_at_idx`(`follow_up_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `follow_up_tasks` (
    `id` CHAR(36) NOT NULL,
    `follow_up_id` CHAR(36) NOT NULL,
    `assigned_to` VARCHAR(120) NOT NULL,
    `due_date` DATE NOT NULL,
    `priority` ENUM('HIGH', 'MEDIUM', 'LOW') NOT NULL,
    `status` ENUM('OPEN', 'IN_PROGRESS', 'COMPLETED') NOT NULL,
    `description` VARCHAR(1000) NULL,
    `updated_by` VARCHAR(120) NOT NULL,
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `follow_up_tasks_follow_up_id_key`(`follow_up_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `follow_up_notes` ADD CONSTRAINT `follow_up_notes_follow_up_id_fkey` FOREIGN KEY (`follow_up_id`) REFERENCES `follow_ups`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `follow_up_reminders` ADD CONSTRAINT `follow_up_reminders_follow_up_id_fkey` FOREIGN KEY (`follow_up_id`) REFERENCES `follow_ups`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `follow_up_tasks` ADD CONSTRAINT `follow_up_tasks_follow_up_id_fkey` FOREIGN KEY (`follow_up_id`) REFERENCES `follow_ups`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
