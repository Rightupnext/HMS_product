-- CreateTable
CREATE TABLE `cs_vendors` (
    `id` CHAR(36) NOT NULL,
    `code` VARCHAR(20) NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `cs_vendors_code_key`(`code`),
    UNIQUE INDEX `cs_vendors_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_locations` (
    `id` CHAR(36) NOT NULL,
    `code` VARCHAR(20) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `store` VARCHAR(100) NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `cs_locations_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_items` (
    `id` CHAR(36) NOT NULL,
    `code` VARCHAR(20) NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `category` VARCHAR(60) NOT NULL,
    `unit` VARCHAR(30) NOT NULL,
    `minimum_stock` INTEGER UNSIGNED NOT NULL,
    `reorder_level` INTEGER UNSIGNED NOT NULL,
    `location` VARCHAR(100) NOT NULL,
    `batch_tracked` BOOLEAN NOT NULL,
    `stock_without_batch` INTEGER UNSIGNED NOT NULL DEFAULT 0,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `cs_items_code_key`(`code`),
    INDEX `cs_items_category_idx`(`category`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_batches` (
    `id` CHAR(36) NOT NULL,
    `item_id` CHAR(36) NOT NULL,
    `batch_no` VARCHAR(40) NOT NULL,
    `received_qty` INTEGER UNSIGNED NOT NULL,
    `accepted_qty` INTEGER UNSIGNED NOT NULL,
    `available_qty` INTEGER UNSIGNED NOT NULL,
    `expiry_date` DATE NOT NULL,
    `manufactured_date` DATE NULL,
    `supplier` VARCHAR(150) NOT NULL,
    `grn_no` VARCHAR(30) NOT NULL,
    `grn_posted_date` DATE NULL,
    `location` VARCHAR(100) NOT NULL,
    `blocked` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `cs_batches_expiry_date_idx`(`expiry_date`),
    UNIQUE INDEX `cs_batches_item_id_batch_no_key`(`item_id`, `batch_no`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_movements` (
    `id` CHAR(36) NOT NULL,
    `ref_key` VARCHAR(80) NOT NULL,
    `movement_no` VARCHAR(30) NOT NULL,
    `item_id` CHAR(36) NOT NULL,
    `moved_at` DATETIME(0) NOT NULL,
    `type` VARCHAR(30) NOT NULL,
    `reference` VARCHAR(40) NOT NULL,
    `qty_in` INTEGER UNSIGNED NOT NULL,
    `qty_out` INTEGER UNSIGNED NOT NULL,
    `balance` INTEGER NOT NULL,
    `performed_by` VARCHAR(120) NOT NULL,
    `source` VARCHAR(255) NOT NULL,
    `remarks` VARCHAR(500) NOT NULL,
    `batch_no` VARCHAR(40) NULL,
    `expiry_date` DATE NULL,
    `location` VARCHAR(100) NULL,
    `source_ref` VARCHAR(80) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `cs_movements_ref_key_key`(`ref_key`),
    UNIQUE INDEX `cs_movements_movement_no_key`(`movement_no`),
    INDEX `cs_movements_item_id_moved_at_idx`(`item_id`, `moved_at`),
    INDEX `cs_movements_reference_idx`(`reference`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_activity` (
    `id` CHAR(36) NOT NULL,
    `entity_type` VARCHAR(20) NOT NULL,
    `entity_no` VARCHAR(30) NOT NULL,
    `position` INTEGER UNSIGNED NOT NULL,
    `at` DATETIME(0) NOT NULL,
    `activity` VARCHAR(80) NOT NULL,
    `staff` VARCHAR(120) NOT NULL,
    `details` VARCHAR(500) NOT NULL,
    `actor_id` CHAR(36) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `cs_activity_entity_type_entity_no_position_idx`(`entity_type`, `entity_no`, `position`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_indents` (
    `id` CHAR(36) NOT NULL,
    `indent_no` VARCHAR(30) NOT NULL,
    `indent_date` DATE NOT NULL,
    `department` VARCHAR(100) NOT NULL,
    `requested_by` VARCHAR(120) NOT NULL,
    `priority` VARCHAR(20) NOT NULL,
    `required_by` DATE NOT NULL,
    `status` VARCHAR(30) NOT NULL,
    `purpose` VARCHAR(500) NOT NULL,
    `linked_issue` VARCHAR(120) NULL,
    `created_by` CHAR(36) NULL,
    `updated_by` CHAR(36) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `cs_indents_indent_no_key`(`indent_no`),
    INDEX `cs_indents_status_indent_date_idx`(`status`, `indent_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_indent_items` (
    `id` CHAR(36) NOT NULL,
    `indent_id` CHAR(36) NOT NULL,
    `position` INTEGER UNSIGNED NOT NULL,
    `item_id` CHAR(36) NOT NULL,
    `requested_qty` INTEGER UNSIGNED NOT NULL,
    `approved_qty` INTEGER UNSIGNED NULL,
    `issued_qty` INTEGER UNSIGNED NULL,
    `remarks` VARCHAR(200) NOT NULL,

    UNIQUE INDEX `cs_indent_items_indent_id_item_id_key`(`indent_id`, `item_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_purchase_requests` (
    `id` CHAR(36) NOT NULL,
    `pr_no` VARCHAR(30) NOT NULL,
    `request_date` DATE NOT NULL,
    `required_by` DATE NOT NULL,
    `requested_by` VARCHAR(120) NOT NULL,
    `priority` VARCHAR(20) NOT NULL,
    `source` VARCHAR(40) NOT NULL,
    `remarks` VARCHAR(500) NOT NULL,
    `status` VARCHAR(30) NOT NULL,
    `review` VARCHAR(200) NULL,
    `linked_po_no` VARCHAR(30) NULL,
    `created_by` CHAR(36) NULL,
    `updated_by` CHAR(36) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `cs_purchase_requests_pr_no_key`(`pr_no`),
    INDEX `cs_purchase_requests_status_request_date_idx`(`status`, `request_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_purchase_request_items` (
    `id` CHAR(36) NOT NULL,
    `pr_id` CHAR(36) NOT NULL,
    `position` INTEGER UNSIGNED NOT NULL,
    `item_id` CHAR(36) NOT NULL,
    `requested_qty` INTEGER UNSIGNED NOT NULL,
    `approved_qty` INTEGER UNSIGNED NULL,
    `unit_cost` DECIMAL(12, 2) NULL,
    `remarks` VARCHAR(200) NOT NULL,

    UNIQUE INDEX `cs_purchase_request_items_pr_id_item_id_key`(`pr_id`, `item_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_purchase_orders` (
    `id` CHAR(36) NOT NULL,
    `po_no` VARCHAR(30) NOT NULL,
    `po_date` DATE NOT NULL,
    `vendor_id` CHAR(36) NOT NULL,
    `linked_pr_no` VARCHAR(30) NULL,
    `expected_date` DATE NOT NULL,
    `location` VARCHAR(100) NOT NULL,
    `payment_terms` VARCHAR(120) NOT NULL,
    `notes` VARCHAR(500) NOT NULL,
    `status` VARCHAR(30) NOT NULL,
    `created_by` CHAR(36) NULL,
    `updated_by` CHAR(36) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `cs_purchase_orders_po_no_key`(`po_no`),
    INDEX `cs_purchase_orders_status_po_date_idx`(`status`, `po_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_purchase_order_items` (
    `id` CHAR(36) NOT NULL,
    `po_id` CHAR(36) NOT NULL,
    `position` INTEGER UNSIGNED NOT NULL,
    `item_id` CHAR(36) NOT NULL,
    `ordered_qty` INTEGER UNSIGNED NOT NULL,
    `unit_price` DECIMAL(12, 2) NOT NULL,
    `discount` DECIMAL(12, 2) NOT NULL,
    `tax_pct` DECIMAL(5, 2) NOT NULL,

    UNIQUE INDEX `cs_purchase_order_items_po_id_item_id_key`(`po_id`, `item_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_grns` (
    `id` CHAR(36) NOT NULL,
    `grn_no` VARCHAR(30) NOT NULL,
    `receipt_type` VARCHAR(20) NOT NULL,
    `received_at` DATETIME(0) NOT NULL,
    `po_id` CHAR(36) NULL,
    `vendor_id` CHAR(36) NOT NULL,
    `store` VARCHAR(100) NOT NULL,
    `location` VARCHAR(100) NOT NULL,
    `challan_no` VARCHAR(40) NOT NULL,
    `challan_date` DATE NULL,
    `invoice_no` VARCHAR(40) NOT NULL,
    `invoice_date` DATE NULL,
    `received_by` VARCHAR(120) NOT NULL,
    `recorded_at` DATETIME(0) NOT NULL,
    `document_name` VARCHAR(200) NULL,
    `remarks` VARCHAR(500) NOT NULL,
    `direct_reason` VARCHAR(60) NULL,
    `auth_ref` VARCHAR(120) NULL,
    `auth_docs` VARCHAR(200) NULL,
    `status` VARCHAR(30) NOT NULL,
    `verification_remarks` VARCHAR(500) NOT NULL,
    `qty_check` VARCHAR(40) NOT NULL,
    `policy_check` VARCHAR(40) NOT NULL,
    `verified_by` VARCHAR(120) NULL,
    `verified_at` DATETIME(0) NULL,
    `posted_by` VARCHAR(120) NULL,
    `posted_at` DATETIME(0) NULL,
    `applied_to_stock` BOOLEAN NOT NULL DEFAULT false,
    `created_by` CHAR(36) NULL,
    `updated_by` CHAR(36) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `cs_grns_grn_no_key`(`grn_no`),
    INDEX `cs_grns_status_received_at_idx`(`status`, `received_at`),
    INDEX `cs_grns_po_id_idx`(`po_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_grn_lines` (
    `id` CHAR(36) NOT NULL,
    `grn_id` CHAR(36) NOT NULL,
    `position` INTEGER UNSIGNED NOT NULL,
    `item_id` CHAR(36) NOT NULL,
    `batch_no` VARCHAR(40) NOT NULL,
    `delivered_qty` INTEGER UNSIGNED NOT NULL,
    `free_qty` INTEGER UNSIGNED NOT NULL,
    `mfg_date` DATE NULL,
    `expiry_date` DATE NULL,
    `storage` VARCHAR(40) NOT NULL,
    `remarks` VARCHAR(200) NOT NULL,
    `rate` DECIMAL(12, 2) NULL,
    `accepted_qty` INTEGER UNSIGNED NULL,
    `rejected_qty` INTEGER UNSIGNED NULL,
    `quarantined_qty` INTEGER UNSIGNED NULL,
    `notes` VARCHAR(300) NOT NULL,

    INDEX `cs_grn_lines_grn_id_position_idx`(`grn_id`, `position`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_stock_issues` (
    `id` CHAR(36) NOT NULL,
    `issue_no` VARCHAR(30) NOT NULL,
    `indent_id` CHAR(36) NOT NULL,
    `department` VARCHAR(100) NOT NULL,
    `requested_by` VARCHAR(120) NOT NULL,
    `issue_date` DATE NOT NULL,
    `issue_time` VARCHAR(5) NOT NULL,
    `issued_by` VARCHAR(120) NOT NULL,
    `status` VARCHAR(30) NOT NULL,
    `remarks` VARCHAR(500) NOT NULL,
    `applied_to_stock` BOOLEAN NOT NULL DEFAULT false,
    `created_by` CHAR(36) NULL,
    `updated_by` CHAR(36) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `cs_stock_issues_issue_no_key`(`issue_no`),
    INDEX `cs_stock_issues_status_issue_date_idx`(`status`, `issue_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_stock_issue_lines` (
    `id` CHAR(36) NOT NULL,
    `issue_id` CHAR(36) NOT NULL,
    `position` INTEGER UNSIGNED NOT NULL,
    `item_id` CHAR(36) NOT NULL,
    `batch_no` VARCHAR(40) NOT NULL,
    `qty` INTEGER UNSIGNED NOT NULL,
    `approved_qty` INTEGER UNSIGNED NULL,
    `previous_qty` INTEGER UNSIGNED NULL,

    INDEX `cs_stock_issue_lines_issue_id_position_idx`(`issue_id`, `position`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_issue_returns` (
    `id` CHAR(36) NOT NULL,
    `return_no` VARCHAR(30) NOT NULL,
    `issue_id` CHAR(36) NOT NULL,
    `department` VARCHAR(100) NOT NULL,
    `return_date` DATE NOT NULL,
    `return_time` VARCHAR(5) NOT NULL,
    `returned_by` VARCHAR(120) NOT NULL,
    `received_by` VARCHAR(120) NOT NULL,
    `status` VARCHAR(30) NOT NULL,
    `remarks` VARCHAR(500) NOT NULL,
    `verification_notes` VARCHAR(500) NOT NULL,
    `decision` VARCHAR(30) NULL,
    `verified_by` VARCHAR(120) NULL,
    `verified_at` DATETIME(0) NULL,
    `applied_to_stock` BOOLEAN NOT NULL DEFAULT false,
    `created_by` CHAR(36) NULL,
    `updated_by` CHAR(36) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `cs_issue_returns_return_no_key`(`return_no`),
    INDEX `cs_issue_returns_status_return_date_idx`(`status`, `return_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_issue_return_lines` (
    `id` CHAR(36) NOT NULL,
    `return_id` CHAR(36) NOT NULL,
    `position` INTEGER UNSIGNED NOT NULL,
    `item_id` CHAR(36) NOT NULL,
    `batch_no` VARCHAR(40) NOT NULL,
    `qty` INTEGER UNSIGNED NOT NULL,

    INDEX `cs_issue_return_lines_return_id_position_idx`(`return_id`, `position`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_issue_return_allocations` (
    `id` CHAR(36) NOT NULL,
    `line_id` CHAR(36) NOT NULL,
    `position` INTEGER UNSIGNED NOT NULL,
    `condition` VARCHAR(20) NOT NULL,
    `qty` INTEGER UNSIGNED NOT NULL,
    `reason` VARCHAR(120) NOT NULL,
    `remarks` VARCHAR(200) NOT NULL,

    INDEX `cs_issue_return_allocations_line_id_position_idx`(`line_id`, `position`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_adjustments` (
    `id` CHAR(36) NOT NULL,
    `adjustment_no` VARCHAR(30) NOT NULL,
    `adjustment_date` DATE NOT NULL,
    `location` VARCHAR(100) NOT NULL,
    `item_id` CHAR(36) NOT NULL,
    `batch_no` VARCHAR(40) NOT NULL,
    `system_stock` INTEGER UNSIGNED NOT NULL,
    `physical_count` INTEGER UNSIGNED NOT NULL,
    `reason` VARCHAR(40) NOT NULL,
    `remarks` VARCHAR(500) NOT NULL,
    `evidence` VARCHAR(200) NULL,
    `requested_by` VARCHAR(120) NOT NULL,
    `requested_by_id` CHAR(36) NULL,
    `status` VARCHAR(30) NOT NULL,
    `posted` BOOLEAN NOT NULL DEFAULT false,
    `approved_by` VARCHAR(120) NULL,
    `approved_at` DATETIME(0) NULL,
    `posted_by` VARCHAR(120) NULL,
    `posted_at` DATETIME(0) NULL,
    `review_remarks` VARCHAR(300) NOT NULL,
    `rejection_reason` VARCHAR(200) NOT NULL,
    `applied_to_stock` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `cs_adjustments_adjustment_no_key`(`adjustment_no`),
    INDEX `cs_adjustments_status_adjustment_date_idx`(`status`, `adjustment_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `cs_batches` ADD CONSTRAINT `cs_batches_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `cs_items`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_movements` ADD CONSTRAINT `cs_movements_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `cs_items`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_indent_items` ADD CONSTRAINT `cs_indent_items_indent_id_fkey` FOREIGN KEY (`indent_id`) REFERENCES `cs_indents`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_indent_items` ADD CONSTRAINT `cs_indent_items_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `cs_items`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_purchase_request_items` ADD CONSTRAINT `cs_purchase_request_items_pr_id_fkey` FOREIGN KEY (`pr_id`) REFERENCES `cs_purchase_requests`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_purchase_request_items` ADD CONSTRAINT `cs_purchase_request_items_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `cs_items`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_purchase_orders` ADD CONSTRAINT `cs_purchase_orders_vendor_id_fkey` FOREIGN KEY (`vendor_id`) REFERENCES `cs_vendors`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_purchase_order_items` ADD CONSTRAINT `cs_purchase_order_items_po_id_fkey` FOREIGN KEY (`po_id`) REFERENCES `cs_purchase_orders`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_purchase_order_items` ADD CONSTRAINT `cs_purchase_order_items_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `cs_items`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_grns` ADD CONSTRAINT `cs_grns_po_id_fkey` FOREIGN KEY (`po_id`) REFERENCES `cs_purchase_orders`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_grns` ADD CONSTRAINT `cs_grns_vendor_id_fkey` FOREIGN KEY (`vendor_id`) REFERENCES `cs_vendors`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_grn_lines` ADD CONSTRAINT `cs_grn_lines_grn_id_fkey` FOREIGN KEY (`grn_id`) REFERENCES `cs_grns`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_grn_lines` ADD CONSTRAINT `cs_grn_lines_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `cs_items`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_stock_issues` ADD CONSTRAINT `cs_stock_issues_indent_id_fkey` FOREIGN KEY (`indent_id`) REFERENCES `cs_indents`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_stock_issue_lines` ADD CONSTRAINT `cs_stock_issue_lines_issue_id_fkey` FOREIGN KEY (`issue_id`) REFERENCES `cs_stock_issues`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_stock_issue_lines` ADD CONSTRAINT `cs_stock_issue_lines_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `cs_items`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_issue_returns` ADD CONSTRAINT `cs_issue_returns_issue_id_fkey` FOREIGN KEY (`issue_id`) REFERENCES `cs_stock_issues`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_issue_return_lines` ADD CONSTRAINT `cs_issue_return_lines_return_id_fkey` FOREIGN KEY (`return_id`) REFERENCES `cs_issue_returns`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_issue_return_lines` ADD CONSTRAINT `cs_issue_return_lines_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `cs_items`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_issue_return_allocations` ADD CONSTRAINT `cs_issue_return_allocations_line_id_fkey` FOREIGN KEY (`line_id`) REFERENCES `cs_issue_return_lines`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cs_adjustments` ADD CONSTRAINT `cs_adjustments_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `cs_items`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

