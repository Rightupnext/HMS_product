-- MySQL 8: read-only source queries for every central-store report and detail field.
-- Executable application queries are the Prisma findMany/include/select calls in
-- src/CentralStore/snapshot.ts; filters/calculations are in reports.ts.
-- Run all source queries in one repeatable-read transaction for a consistent report.
-- Separate line queries deliberately avoid multiplying quantities through joins.
START TRANSACTION READ ONLY;

SELECT c.* FROM cs_categories c ORDER BY c.code;
SELECT i.* FROM cs_items i ORDER BY i.code;
SELECT b.*, i.code AS item_code FROM cs_batches b
JOIN cs_items i ON i.id=b.item_id ORDER BY b.created_at,b.batch_no;
SELECT m.*, i.code AS item_code FROM cs_movements m
JOIN cs_items i ON i.id=m.item_id ORDER BY m.moved_at,m.movement_no;
SELECT v.* FROM cs_vendors v ORDER BY v.code;
SELECT l.* FROM cs_locations l ORDER BY l.code;
SELECT a.* FROM cs_activity a ORDER BY a.entity_type,a.entity_no,a.position;

SELECT h.* FROM cs_indents h ORDER BY h.indent_no DESC;
SELECT l.*, i.code AS item_code FROM cs_indent_items l
JOIN cs_items i ON i.id=l.item_id ORDER BY l.indent_id,l.position;
SELECT h.* FROM cs_purchase_requests h ORDER BY h.pr_no DESC;
SELECT l.*, i.code AS item_code FROM cs_purchase_request_items l
JOIN cs_items i ON i.id=l.item_id ORDER BY l.pr_id,l.position;
SELECT h.*, v.code AS vendor_code, v.name AS vendor_name
FROM cs_purchase_orders h JOIN cs_vendors v ON v.id=h.vendor_id ORDER BY h.po_no DESC;
SELECT l.*, i.code AS item_code FROM cs_purchase_order_items l
JOIN cs_items i ON i.id=l.item_id ORDER BY l.po_id,l.position;
SELECT h.*, v.code AS vendor_code, v.name AS vendor_name, p.po_no
FROM cs_grns h JOIN cs_vendors v ON v.id=h.vendor_id
LEFT JOIN cs_purchase_orders p ON p.id=h.po_id ORDER BY h.grn_no DESC;
SELECT l.*, i.code AS item_code FROM cs_grn_lines l
JOIN cs_items i ON i.id=l.item_id ORDER BY l.grn_id,l.position;
SELECT h.*, d.indent_no FROM cs_stock_issues h
JOIN cs_indents d ON d.id=h.indent_id ORDER BY h.issue_no DESC;
SELECT l.*, i.code AS item_code FROM cs_stock_issue_lines l
JOIN cs_items i ON i.id=l.item_id ORDER BY l.issue_id,l.position;
SELECT h.*, s.issue_no FROM cs_issue_returns h
JOIN cs_stock_issues s ON s.id=h.issue_id ORDER BY h.return_no DESC;
SELECT l.*, i.code AS item_code FROM cs_issue_return_lines l
JOIN cs_items i ON i.id=l.item_id ORDER BY l.return_id,l.position;
SELECT a.* FROM cs_issue_return_allocations a ORDER BY a.line_id,a.position;
SELECT h.*, i.code AS item_code FROM cs_adjustments h
JOIN cs_items i ON i.id=h.item_id ORDER BY h.adjustment_no DESC;

COMMIT;
