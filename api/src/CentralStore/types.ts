// API shapes for the central store workspace. They mirror the frontend records
// (frontend/src/features/central-store) so a snapshot can replace local demo state 1:1.
// Document ids are their display numbers (IND-2026-0142, PO-2026-0087 …); item ids are item codes.

export type Activity={at:string;activity:string;staff:string;details:string};

export type StoreItem={id:string;name:string;category:string;unit:string;minimum:number;reorder:number;location:string;batchTracked:boolean;stockWithoutBatch?:number;type?:string;manufacturer?:string;description?:string;storage?:string;hsn?:string;taxPct?:number;purchaseUnit?:string;expiryTracked?:boolean;active?:boolean;preferredVendor?:string;maximum?:number;remarks?:string;createdBy?:string;createdAt?:string;updatedBy?:string;updatedAt?:string};
export type StoreCategory={id:string;name:string;description:string;active:boolean;createdBy:string;createdAt:string;updatedBy:string;updatedAt:string};
export type StoreBatch={id:string;itemId:string;received:number;accepted:number;available:number;expiry:string;manufactured?:string;supplier:string;grn:string;grnPosted:string;location:string;blocked?:boolean};
export type MovementType='Stock Receipt (GRN)'|'Stock Issue'|'Issue Return'|'Stock Adjustment';
export type StockMovement={id:string;no:string;batch?:string;expiry?:string;location?:string;sourceRef?:string;itemId:string;at:string;type:MovementType;reference:string;qtyIn:number;qtyOut:number;balance:number;by:string;source:string;remarks:string};

export type IndentLine={itemId:string;requested:number;approved?:number;issued?:number;remarks:string};
export type Indent={id:string;date:string;department:string;requestedBy:string;priority:string;requiredBy:string;status:string;purpose:string;items:IndentLine[];linkedIssue?:string;activity:Activity[]};

export type PrLine={itemId:string;requested:number;approved?:number;unitCost?:number;remarks:string};
export type PurchaseRequest={id:string;date:string;requiredBy:string;requestedBy:string;priority:string;source:string;remarks:string;status:string;items:PrLine[];review?:string;linkedPo?:string;activity:Activity[]};

export type PoLine={itemId:string;ordered:number;unitPrice:number;discount:number;taxPct:number};
export type PurchaseOrder={id:string;date:string;vendor:string;linkedPr?:string;expected:string;location:string;paymentTerms:string;notes:string;status:string;items:PoLine[];activity:Activity[]};

export type GrnAllocation={itemId:string;batch:string;delivered:number;free:number;mfg:string;expiry:string;storage:string;remarks:string;rate?:number;accepted?:number;rejected?:number;quarantined?:number;notes:string};
export type Grn={id:string;type:'Against PO'|'Direct GRN';at:string;poId?:string;vendor:string;store:string;location:string;challan:string;challanDate:string;invoiceNo:string;invoiceDate:string;receivedBy:string;createdAt:string;document?:string;remarks:string;directReason?:string;authRef?:string;authDocs?:string;status:string;lines:GrnAllocation[];verificationRemarks:string;qtyCheck:string;policyCheck:string;verifiedBy?:string;verifiedAt?:string;postedBy?:string;postedAt?:string;appliedToStock?:boolean;activity:Activity[]};

export type IssueLine={itemId:string;batch:string;qty:number;approved?:number;previous?:number};
export type StockIssue={id:string;indentId:string;department:string;requestedBy:string;date:string;time:string;issuedBy:string;status:string;remarks:string;lines:IssueLine[];activity:Activity[];appliedToStock?:boolean};

export type ReturnAllocation={condition:'Good'|'Damaged'|'Expired';qty:number;reason:string;remarks:string};
export type ReturnLine={itemId:string;batch:string;qty:number;allocations:ReturnAllocation[]};
export type IssueReturn={id:string;issueId:string;department:string;date:string;time:string;returnedBy:string;receivedBy:string;status:string;remarks:string;lines:ReturnLine[];verificationNotes:string;decision?:string;verifiedBy?:string;verifiedAt?:string;appliedToStock?:boolean;activity:Activity[]};

export type Adjustment={id:string;date:string;location:string;itemId:string;batch:string;systemStock:number;physical:number;reason:string;remarks:string;evidence?:string;requestedBy:string;status:string;posted:boolean;approvedBy?:string;approvedAt?:string;postedBy?:string;postedAt?:string;reviewRemarks:string;rejectionReason:string;activity:Activity[];appliedToStock?:boolean};

export type Vendor={id:string;name:string;type:string;description:string;contact:string;phone:string;altPhone:string;email:string;website:string;address1:string;address2:string;city:string;state:string;postal:string;country:string;gstin:string;pan:string;paymentTerms:string;remarks:string;active:boolean;createdBy:string;createdAt:string;updatedBy:string;updatedAt:string};
export type Location={id:string;name:string;type:string;description:string;building:string;floor:string;room:string;notes:string;parent:string;storage:string;restrictions:string;active:boolean;createdBy:string;createdAt:string;updatedBy:string;updatedAt:string};

export type Snapshot={categories:StoreCategory[];items:StoreItem[];batches:StoreBatch[];movements:StockMovement[];vendors:Vendor[];locations:Location[];indents:Indent[];prs:PurchaseRequest[];pos:PurchaseOrder[];grns:Grn[];issues:StockIssue[];returns:IssueReturn[];adjustments:Adjustment[];today:string};

/** The signed-in user performing a central store action. */
export type Actor={id:string;name:string};
