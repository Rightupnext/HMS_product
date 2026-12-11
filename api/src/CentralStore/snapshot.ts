import type {Db} from '../Database/prisma.js';
import {fromDbDate,fromWallClock,hospitalToday} from '../Utilities/dates.js';
import type {Activity,Snapshot} from './types.js';

const day=(d:Date|null|undefined)=>d?fromDbDate(d):'';
const wall=(d:Date|null|undefined)=>d?fromWallClock(d):undefined;
const num=(d:{toNumber():number}|null|undefined)=>d==null?undefined:d.toNumber();
const opt=<T,>(v:T|null|undefined)=>v??undefined;
const stamp=(d:Date)=>d.toISOString().slice(0,16);

/** Reads the full central store state in the shape the workspace uses. */
export async function loadSnapshot(db:Db):Promise<Snapshot>{
 const [categories,items,batches,movements,vendors,locations,activity,indents,prs,pos,grns,issues,returns,adjustments]=await Promise.all([
  db.csCategory.findMany({orderBy:{code:'asc'}}),
  // Inactive items stay in the snapshot for history; new documents only accept active items.
  db.csItem.findMany({orderBy:{code:'asc'}}),
  db.csBatch.findMany({include:{item:{select:{code:true}}},orderBy:[{createdAt:'asc'},{batchNo:'asc'}]}),
  db.csMovement.findMany({include:{item:{select:{code:true}}},orderBy:[{movedAt:'asc'},{movementNo:'asc'}]}),
  // Inactive vendors and locations stay listed for history; new documents only accept active ones.
  db.csVendor.findMany({orderBy:{code:'asc'}}),
  db.csLocation.findMany({orderBy:{code:'asc'}}),
  db.csActivity.findMany({orderBy:[{entityType:'asc'},{entityNo:'asc'},{position:'asc'}]}),
  db.csIndent.findMany({include:{items:{include:{item:{select:{code:true}}},orderBy:{position:'asc'}}},orderBy:{indentNo:'desc'}}),
  db.csPurchaseRequest.findMany({include:{items:{include:{item:{select:{code:true}}},orderBy:{position:'asc'}}},orderBy:{prNo:'desc'}}),
  db.csPurchaseOrder.findMany({include:{vendor:true,items:{include:{item:{select:{code:true}}},orderBy:{position:'asc'}}},orderBy:{poNo:'desc'}}),
  db.csGrn.findMany({include:{vendor:true,po:{select:{poNo:true}},lines:{include:{item:{select:{code:true}}},orderBy:{position:'asc'}}},orderBy:{grnNo:'desc'}}),
  db.csStockIssue.findMany({include:{indent:{select:{indentNo:true}},lines:{include:{item:{select:{code:true}}},orderBy:{position:'asc'}}},orderBy:{issueNo:'desc'}}),
  db.csIssueReturn.findMany({include:{issue:{select:{issueNo:true}},lines:{include:{item:{select:{code:true}},allocations:{orderBy:{position:'asc'}}},orderBy:{position:'asc'}}},orderBy:{returnNo:'desc'}}),
  db.csAdjustment.findMany({include:{item:{select:{code:true}}},orderBy:{adjustmentNo:'desc'}})
 ]);
 const history=new Map<string,Activity[]>();
 for(const a of activity){const key=a.entityType+'|'+a.entityNo;const list=history.get(key)??[];list.push({at:fromWallClock(a.at),activity:a.activity,staff:a.staff,details:a.details});history.set(key,list)}
 const log=(type:string,no:string)=>history.get(type+'|'+no)??[];
 return {
  today:hospitalToday(),
  categories:categories.map(c=>({id:c.code,name:c.name,description:c.description,active:c.isActive,createdBy:c.createdBy,createdAt:c.createdAt.toISOString().slice(0,16),updatedBy:c.updatedBy,updatedAt:c.updatedAt.toISOString().slice(0,16)})),
  items:items.map(i=>({id:i.code,name:i.name,category:i.category,unit:i.unit,minimum:i.minimumStock,reorder:i.reorderLevel,location:i.location,batchTracked:i.batchTracked,stockWithoutBatch:i.batchTracked?undefined:i.stockWithoutBatch,type:i.itemType,manufacturer:i.manufacturer,description:i.description,storage:i.storageConditions,hsn:i.hsnCode,taxPct:num(i.taxPct),purchaseUnit:opt(i.purchaseUnit),expiryTracked:i.expiryTracked,active:i.isActive,preferredVendor:opt(i.preferredVendor),maximum:opt(i.maximumStock),remarks:i.remarks,createdBy:i.createdBy,createdAt:i.createdAt.toISOString().slice(0,16),updatedBy:i.updatedBy,updatedAt:i.updatedAt.toISOString().slice(0,16)})),
  batches:batches.map(b=>({id:b.batchNo,itemId:b.item.code,received:b.receivedQty,accepted:b.acceptedQty,available:b.availableQty,expiry:day(b.expiryDate),manufactured:b.manufacturedDate?day(b.manufacturedDate):undefined,supplier:b.supplier,grn:b.grnNo,grnPosted:day(b.grnPostedDate),location:b.location,blocked:b.blocked||undefined})),
  movements:movements.map(m=>({id:m.refKey,no:m.movementNo,batch:opt(m.batchNo),expiry:m.expiryDate?day(m.expiryDate):undefined,location:opt(m.location),sourceRef:opt(m.sourceRef),itemId:m.item.code,at:fromWallClock(m.movedAt),type:m.type as Snapshot['movements'][number]['type'],reference:m.reference,qtyIn:m.qtyIn,qtyOut:m.qtyOut,balance:m.balance,by:m.performedBy,source:m.source,remarks:m.remarks})),
  vendors:vendors.map(v=>({id:v.code,name:v.name,type:v.vendorType,description:v.description,contact:v.contactPerson,phone:v.phone,altPhone:v.altPhone,email:v.email,website:v.website,address1:v.addressLine1,address2:v.addressLine2,city:v.city,state:v.state,postal:v.postalCode,country:v.country,gstin:v.gstin,pan:v.pan,paymentTerms:v.paymentTerms,remarks:v.remarks,active:v.isActive,createdBy:v.createdBy,createdAt:stamp(v.createdAt),updatedBy:v.updatedBy,updatedAt:stamp(v.updatedAt)})),
  locations:locations.map(l=>({id:l.code,name:l.name,type:l.locationType,description:l.description,building:l.building,floor:l.floor,room:l.room,notes:l.notes,parent:l.parentCode,storage:l.storageConditions,restrictions:l.restrictions,active:l.isActive,createdBy:l.createdBy,createdAt:stamp(l.createdAt),updatedBy:l.updatedBy,updatedAt:stamp(l.updatedAt)})),
  indents:indents.map(i=>({id:i.indentNo,date:day(i.indentDate),department:i.department,requestedBy:i.requestedBy,priority:i.priority,requiredBy:day(i.requiredBy),status:i.status,purpose:i.purpose,linkedIssue:opt(i.linkedIssue),items:i.items.map(l=>({itemId:l.item.code,requested:l.requestedQty,approved:opt(l.approvedQty),issued:opt(l.issuedQty),remarks:l.remarks})),activity:log('indent',i.indentNo)})),
  prs:prs.map(p=>({id:p.prNo,date:day(p.requestDate),requiredBy:day(p.requiredBy),requestedBy:p.requestedBy,priority:p.priority,source:p.source,remarks:p.remarks,status:p.status,review:opt(p.review),linkedPo:opt(p.linkedPoNo),items:p.items.map(l=>({itemId:l.item.code,requested:l.requestedQty,approved:opt(l.approvedQty),unitCost:num(l.unitCost),remarks:l.remarks})),activity:log('pr',p.prNo)})),
  pos:pos.map(p=>({id:p.poNo,date:day(p.poDate),vendor:p.vendor.name,linkedPr:opt(p.linkedPrNo),expected:day(p.expectedDate),location:p.location,paymentTerms:p.paymentTerms,notes:p.notes,status:p.status,items:p.items.map(l=>({itemId:l.item.code,ordered:l.orderedQty,unitPrice:l.unitPrice.toNumber(),discount:l.discount.toNumber(),taxPct:l.taxPct.toNumber()})),activity:log('po',p.poNo)})),
  grns:grns.map(g=>({id:g.grnNo,type:g.receiptType as 'Against PO'|'Direct GRN',at:fromWallClock(g.receivedAt),poId:g.po?.poNo,vendor:g.vendor.name,store:g.store,location:g.location,challan:g.challanNo,challanDate:day(g.challanDate),invoiceNo:g.invoiceNo,invoiceDate:day(g.invoiceDate),receivedBy:g.receivedBy,createdAt:fromWallClock(g.recordedAt),document:opt(g.documentName),remarks:g.remarks,directReason:opt(g.directReason),authRef:opt(g.authRef),authDocs:opt(g.authDocs),status:g.status,verificationRemarks:g.verificationRemarks,qtyCheck:g.qtyCheck,policyCheck:g.policyCheck,verifiedBy:opt(g.verifiedBy),verifiedAt:wall(g.verifiedAt),postedBy:opt(g.postedBy),postedAt:wall(g.postedAt),appliedToStock:g.appliedToStock,
   lines:g.lines.map(l=>({itemId:l.item.code,batch:l.batchNo,delivered:l.deliveredQty,free:l.freeQty,mfg:day(l.mfgDate),expiry:day(l.expiryDate),storage:l.storage,remarks:l.remarks,rate:num(l.rate),accepted:opt(l.acceptedQty),rejected:opt(l.rejectedQty),quarantined:opt(l.quarantinedQty),notes:l.notes})),activity:log('grn',g.grnNo)})),
  issues:issues.map(i=>({id:i.issueNo,indentId:i.indent.indentNo,department:i.department,requestedBy:i.requestedBy,date:day(i.issueDate),time:i.issueTime,issuedBy:i.issuedBy,status:i.status,remarks:i.remarks,appliedToStock:i.appliedToStock,lines:i.lines.map(l=>({itemId:l.item.code,batch:l.batchNo,qty:l.qty,approved:opt(l.approvedQty),previous:opt(l.previousQty)})),activity:log('issue',i.issueNo)})),
  returns:returns.map(r=>({id:r.returnNo,issueId:r.issue.issueNo,department:r.department,date:day(r.returnDate),time:r.returnTime,returnedBy:r.returnedBy,receivedBy:r.receivedBy,status:r.status,remarks:r.remarks,verificationNotes:r.verificationNotes,decision:opt(r.decision),verifiedBy:opt(r.verifiedBy),verifiedAt:wall(r.verifiedAt),appliedToStock:r.appliedToStock,lines:r.lines.map(l=>({itemId:l.item.code,batch:l.batchNo,qty:l.qty,allocations:l.allocations.map(a=>({condition:a.condition as 'Good'|'Damaged'|'Expired',qty:a.qty,reason:a.reason,remarks:a.remarks}))})),activity:log('return',r.returnNo)})),
  adjustments:adjustments.map(a=>({id:a.adjustmentNo,date:day(a.adjustmentDate),location:a.location,itemId:a.item.code,batch:a.batchNo,systemStock:a.systemStock,physical:a.physicalCount,reason:a.reason,remarks:a.remarks,evidence:opt(a.evidence),requestedBy:a.requestedBy,status:a.status,posted:a.posted,approvedBy:opt(a.approvedBy),approvedAt:wall(a.approvedAt),postedBy:opt(a.postedBy),postedAt:wall(a.postedAt),reviewRemarks:a.reviewRemarks,rejectionReason:a.rejectionReason,appliedToStock:a.appliedToStock,activity:log('adjustment',a.adjustmentNo)}))
 };
}
