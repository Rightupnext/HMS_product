import {z} from 'zod';

const isoDate=z.string().regex(/^\d{4}-\d{2}-\d{2}$/,'Use YYYY-MM-DD.');
const optDate=z.union([isoDate,z.literal('')]);
const wallClock=z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/,'Use YYYY-MM-DDTHH:mm.');
const text=(max:number)=>z.string().trim().max(max);
const optText=(max:number)=>z.string().trim().max(max).optional();
const qty=z.number().int().min(0).max(1_000_000);
const money=z.number().min(0).max(99_999_999.99);
const code=z.string().trim().min(1).max(40);

export const docNo=z.string().regex(/^[A-Z]{2,4}-\d{4}-\d{4}$/,'Invalid document number.');
export const priority=z.enum(['Normal','Urgent','Emergency']);

export const indentInput=z.object({
 department:text(100).min(1,'Select the requesting department.'),
 requiredBy:isoDate,
 priority,
 purpose:text(500).default(''),
 items:z.array(z.object({itemId:code,requested:qty,remarks:text(200).default('')})).min(1,'Add at least one requested item.').max(100)
});

export const prInput=z.object({
 requiredBy:isoDate,
 priority,
 source:z.enum(['Low Stock','Department Requirement','Manual Request']),
 remarks:text(500).default(''),
 items:z.array(z.object({itemId:code,requested:qty,unitCost:money.optional(),remarks:text(200).default('')})).min(1,'Add at least one requested item.').max(100)
});

export const poInput=z.object({
 vendor:text(150).min(1,'Select the vendor.'),
 linkedPr:docNo.optional(),
 expected:isoDate,
 location:text(100).min(1),
 notes:text(500).default(''),
 items:z.array(z.object({itemId:code,ordered:qty,unitPrice:money,discount:money,taxPct:z.number().min(0).max(100)})).min(1,'Add at least one order item.').max(100)
});
export const poStatusInput=z.object({to:z.enum(['Pending Approval','Approved','Sent to Vendor'])});

const grnLine=z.object({
 itemId:code,batch:text(40).default(''),delivered:qty,free:qty.default(0),mfg:optDate.default(''),expiry:optDate.default(''),
 storage:text(40).default('LOC-001'),remarks:text(200).default(''),rate:money.optional(),
 accepted:qty.optional(),rejected:qty.optional(),quarantined:qty.optional(),notes:text(300).default('')
});
export const grnInput=z.object({
 type:z.enum(['Against PO','Direct GRN']),
 at:wallClock,
 poId:docNo.optional(),
 vendor:text(150).default(''),
 store:text(100).min(1),
 location:text(100).min(1),
 challan:text(40).default(''),challanDate:optDate.default(''),
 invoiceNo:text(40).default(''),invoiceDate:optDate.default(''),
 document:optText(200),remarks:text(500).default(''),
 directReason:z.enum(['Approved Emergency Purchase','Approved Non-PO Purchase','Other Authorized Exception']).optional(),
 authRef:optText(120),authDocs:optText(200),
 lines:z.array(grnLine).max(200)
});
export const grnVerification=z.object({
 lines:z.array(grnLine).max(200),
 verificationRemarks:text(500).default(''),
 qtyCheck:z.enum(['Review required','Checked']),
 policyCheck:z.enum(['Confirm configured requirements','Confirmed'])
});

export const issueInput=z.object({
 indentId:docNo,
 date:isoDate,
 remarks:text(500).default(''),
 lines:z.array(z.object({itemId:code,batch:text(40).default(''),qty})).max(100)
});

export const returnInput=z.object({
 issueId:docNo,
 date:isoDate,
 returnedBy:text(120).default(''),
 remarks:text(500).default(''),
 lines:z.array(z.object({itemId:code,batch:text(40).default(''),qty,allocations:z.array(z.object({condition:z.enum(['Good','Damaged','Expired']),qty,reason:text(120).default(''),remarks:text(200).default('')})).max(3)})).max(100)
});
export const returnVerify=z.object({decision:z.enum(['Accept','Partially Accept','Reject']),notes:text(500)});

export const adjustmentInput=z.object({
 date:isoDate,
 location:text(100).min(1),
 itemId:code,
 batch:text(40).default(''),
 physical:qty,
 reason:z.enum(['Physical Count Discrepancy','Damaged Stock','Expired Stock','Lost Stock','Data Correction','Other']),
 remarks:text(500).default(''),
 evidence:optText(200)
});
export const adjustmentReview=z.object({reviewRemarks:text(300).default('')});
export const adjustmentReject=z.object({reason:text(200).min(1,'Enter the rejection reason.'),reviewRemarks:text(300).default('')});

export const masterCode=z.string().regex(/^[A-Z]{2,4}-\d{3,4}$/,'Invalid master code.');
export const itemInput=z.object({
 name:text(150).min(1,'Enter the item name.'),
 category:text(60).min(1,'Select an item category.'),
 type:z.enum(['Medical Consumable','Surgical Supply','General Supply','Equipment','Other']),
 manufacturer:text(150).default(''),description:text(300).default(''),
 unit:z.enum(['Boxes','Pieces','Packs','Bottles','Pairs','Reams']),
 minimum:qty,reorder:qty.default(0),
 batchTracked:z.boolean(),expiryTracked:z.boolean(),
 storage:text(200).default(''),hsn:text(20).default(''),
 purchaseUnit:z.union([z.enum(['Box','Piece','Pack','Bottle','Pair','Ream']),z.literal('')]).default(''),
 active:z.boolean(),remarks:text(300).default('')
});
export const categoryInput=z.object({name:text(60).min(1,'Enter the category name.'),description:text(300).default(''),active:z.boolean()});
export const statusInput=z.object({active:z.boolean()});
const optEmail=z.union([z.string().trim().email('Enter a valid email address.').max(150),z.literal('')]).default('');
const optPhone=z.union([z.string().trim().regex(/^[0-9+\- ]{6,15}$/,'Enter a valid phone number.'),z.literal('')]).default('');
export const vendorInput=z.object({
 name:text(150).min(1,'Enter the vendor name.'),
 type:z.union([z.enum(['Medical Supplies','Surgical Supplies','Laboratory Supplies','General Supplies','Equipment Supplier','Other']),z.literal('')]).default(''),
 description:text(300).default(''),contact:text(120).default(''),phone:optPhone,altPhone:optPhone,email:optEmail,website:text(150).default(''),
 address1:text(200).default(''),address2:text(200).default(''),city:text(80).default(''),state:text(60).default(''),postal:text(10).default(''),country:text(60).default('India'),
 gstin:z.union([z.string().trim().toUpperCase().regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/,'Enter a valid 15-character GSTIN.'),z.literal('')]).default(''),
 pan:z.union([z.string().trim().toUpperCase().regex(/^[A-Z]{5}[0-9]{4}[A-Z]$/,'Enter a valid PAN.'),z.literal('')]).default(''),
 paymentTerms:text(40).default('Not configured'),remarks:text(300).default(''),active:z.boolean()
}).refine(v=>v.country!=='India'||!v.postal||/^[1-9][0-9]{5}$/.test(v.postal),{message:'Enter a 6-digit Indian postal code.',path:['postal']});
export const locationInput=z.object({
 name:text(100).min(1,'Enter the location name.'),
 type:z.enum(['Central Store','Main Warehouse','Storage Room','Cold Storage','Restricted Storage','Other']),
 description:text(300).default(''),building:text(60).default(''),floor:text(30).default(''),room:text(60).default(''),notes:text(300).default(''),
 storage:text(200).default(''),restrictions:text(200).default(''),active:z.boolean()
});

export const withSubmit=<T extends z.ZodTypeAny>(data:T)=>z.object({data,submit:z.boolean().default(false)});
