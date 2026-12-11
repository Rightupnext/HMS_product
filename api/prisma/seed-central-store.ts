// Seeds the central store master data and the illustrative workflow records shown in the
// designs. The data file is exported from the frontend demo records
// (frontend/src/features/central-store), so server and local demo start from the same state.
// Safe to re-run: it does nothing when central store items already exist.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {PrismaClient,Prisma} from '@prisma/client';
import type {Activity,Adjustment,Grn,Indent,IssueReturn,Location,PurchaseOrder,PurchaseRequest,StockIssue,StockMovement,StoreBatch,StoreCategory,StoreItem,Vendor} from '../src/CentralStore/types.js';

type SeedFile={categories:StoreCategory[];items:StoreItem[];batches:StoreBatch[];movements:StockMovement[];vendors:Vendor[];locations:Location[];indents:Indent[];prs:PurchaseRequest[];pos:PurchaseOrder[];grns:Grn[];issues:StockIssue[];returns:IssueReturn[];adjustments:Adjustment[]};
const data:SeedFile=JSON.parse(readFileSync(fileURLToPath(new URL('./central-store-seed.json',import.meta.url)),'utf8'));
const prisma=new PrismaClient();
const day=(s:string)=>new Date(`${s.slice(0,10)}T00:00:00Z`);
const optDay=(s?:string)=>s?day(s):null;
const wall=(s:string)=>new Date(`${s.slice(0,16)}:00Z`);
const optWall=(s?:string)=>s?wall(s):null;
const dec=(n?:number)=>n==null?null:new Prisma.Decimal(n);

async function main(){
 // Databases seeded before the category master existed still receive the categories.
 if(!await prisma.csCategory.count())await prisma.csCategory.createMany({data:data.categories.map(c=>({code:c.id,name:c.name,description:c.description,isActive:c.active,createdBy:c.createdBy,updatedBy:c.updatedBy,createdAt:wall(c.createdAt)}))});
 // Vendor and location master details are upserted, so earlier seeds also receive contact and address fields.
 for(const v of data.vendors){const fields={name:v.name,vendorType:v.type,description:v.description,contactPerson:v.contact,phone:v.phone,altPhone:v.altPhone,email:v.email,website:v.website,addressLine1:v.address1,addressLine2:v.address2,city:v.city,state:v.state,postalCode:v.postal,country:v.country,gstin:v.gstin,pan:v.pan,paymentTerms:v.paymentTerms,remarks:v.remarks,isActive:v.active,createdBy:v.createdBy,updatedBy:v.updatedBy};await prisma.csVendor.upsert({where:{code:v.id},create:{code:v.id,...fields,createdAt:wall(v.createdAt)},update:fields})}
 for(const l of data.locations){const fields={name:l.name,store:'Central Store',locationType:l.type,description:l.description,building:l.building,floor:l.floor,room:l.room,notes:l.notes,parentCode:l.parent,storageConditions:l.storage,restrictions:l.restrictions,isActive:l.active,createdBy:l.createdBy,updatedBy:l.updatedBy};await prisma.csLocation.upsert({where:{code:l.id},create:{code:l.id,...fields,createdAt:wall(l.createdAt)},update:fields})}
 if(await prisma.csItem.count()){console.log('Central store data already present; skipping seed.');return}
 await prisma.$transaction(async tx=>{
  const activity=async(type:string,no:string,entries:Activity[])=>{if(entries.length)await tx.csActivity.createMany({data:entries.map((a,position)=>({entityType:type,entityNo:no,position,at:wall(a.at),activity:a.activity,staff:a.staff,details:a.details}))})};
  const vendor=new Map((await tx.csVendor.findMany()).map(v=>[v.name,v.id]));
  const item=new Map<string,string>();
  for(const i of data.items)item.set(i.id,(await tx.csItem.create({data:{code:i.id,name:i.name,category:i.category,unit:i.unit,minimumStock:i.minimum,reorderLevel:i.reorder,location:i.location,batchTracked:i.batchTracked,stockWithoutBatch:i.stockWithoutBatch??0,itemType:i.type??'Medical Consumable',manufacturer:i.manufacturer??'',description:i.description??'',storageConditions:i.storage??'',hsnCode:i.hsn??'',taxPct:dec(i.taxPct),purchaseUnit:i.purchaseUnit??null,expiryTracked:i.expiryTracked??i.batchTracked,isActive:i.active!==false,preferredVendor:i.preferredVendor??null,maximumStock:i.maximum??null,remarks:i.remarks??'',createdBy:i.createdBy??'',updatedBy:i.updatedBy??'',...(i.createdAt?{createdAt:wall(i.createdAt)}:{})}})).id);
  for(const b of data.batches)await tx.csBatch.create({data:{itemId:item.get(b.itemId)!,batchNo:b.id,receivedQty:b.received,acceptedQty:b.accepted,availableQty:b.available,expiryDate:day(b.expiry),manufacturedDate:optDay(b.manufactured),supplier:b.supplier,grnNo:b.grn,grnPostedDate:optDay(b.grnPosted),location:b.location,blocked:!!b.blocked}});
  for(const m of data.movements)await tx.csMovement.create({data:{refKey:m.id,movementNo:m.no,itemId:item.get(m.itemId)!,movedAt:wall(m.at),type:m.type,reference:m.reference,qtyIn:m.qtyIn,qtyOut:m.qtyOut,balance:m.balance,performedBy:m.by,source:m.source,remarks:m.remarks,batchNo:m.batch??null,expiryDate:optDay(m.expiry),location:m.location??null,sourceRef:m.sourceRef??null}});

  const indent=new Map<string,string>();
  for(const i of data.indents){
   indent.set(i.id,(await tx.csIndent.create({data:{indentNo:i.id,indentDate:day(i.date),department:i.department,requestedBy:i.requestedBy,priority:i.priority,requiredBy:day(i.requiredBy),status:i.status,purpose:i.purpose,linkedIssue:i.linkedIssue??null,items:{create:i.items.map((l,position)=>({position,itemId:item.get(l.itemId)!,requestedQty:l.requested,approvedQty:l.approved??null,issuedQty:l.issued??null,remarks:l.remarks}))}}})).id);
   await activity('indent',i.id,i.activity);
  }
  for(const p of data.prs){
   await tx.csPurchaseRequest.create({data:{prNo:p.id,requestDate:day(p.date),requiredBy:day(p.requiredBy),requestedBy:p.requestedBy,priority:p.priority,source:p.source,remarks:p.remarks,status:p.status,review:p.review??null,linkedPoNo:p.linkedPo??null,items:{create:p.items.map((l,position)=>({position,itemId:item.get(l.itemId)!,requestedQty:l.requested,approvedQty:l.approved??null,unitCost:dec(l.unitCost),remarks:l.remarks}))}}});
   await activity('pr',p.id,p.activity);
  }
  const po=new Map<string,string>();
  for(const p of data.pos){
   po.set(p.id,(await tx.csPurchaseOrder.create({data:{poNo:p.id,poDate:day(p.date),vendorId:vendor.get(p.vendor)!,linkedPrNo:p.linkedPr??null,expectedDate:day(p.expected),location:p.location,paymentTerms:p.paymentTerms,notes:p.notes,status:p.status,items:{create:p.items.map((l,position)=>({position,itemId:item.get(l.itemId)!,orderedQty:l.ordered,unitPrice:new Prisma.Decimal(l.unitPrice),discount:new Prisma.Decimal(l.discount),taxPct:new Prisma.Decimal(l.taxPct)}))}}})).id);
   await activity('po',p.id,p.activity);
  }
  for(const g of data.grns){
   await tx.csGrn.create({data:{grnNo:g.id,receiptType:g.type,receivedAt:wall(g.at),poId:g.poId?po.get(g.poId)!:null,vendorId:vendor.get(g.vendor)!,store:g.store,location:g.location,challanNo:g.challan,challanDate:optDay(g.challanDate),invoiceNo:g.invoiceNo,invoiceDate:optDay(g.invoiceDate),receivedBy:g.receivedBy,recordedAt:wall(g.createdAt),documentName:g.document??null,remarks:g.remarks,directReason:g.directReason??null,authRef:g.authRef??null,authDocs:g.authDocs??null,status:g.status,verificationRemarks:g.verificationRemarks,qtyCheck:g.qtyCheck,policyCheck:g.policyCheck,verifiedBy:g.verifiedBy??null,verifiedAt:optWall(g.verifiedAt),postedBy:g.postedBy??null,postedAt:optWall(g.postedAt),appliedToStock:!!g.appliedToStock,
    lines:{create:g.lines.map((l,position)=>({position,itemId:item.get(l.itemId)!,batchNo:l.batch,deliveredQty:l.delivered,freeQty:l.free,mfgDate:optDay(l.mfg),expiryDate:optDay(l.expiry),storage:l.storage,remarks:l.remarks,rate:dec(l.rate),acceptedQty:l.accepted??null,rejectedQty:l.rejected??null,quarantinedQty:l.quarantined??null,notes:l.notes}))}}});
   await activity('grn',g.id,g.activity);
  }
  const issue=new Map<string,string>();
  for(const i of data.issues){
   issue.set(i.id,(await tx.csStockIssue.create({data:{issueNo:i.id,indentId:indent.get(i.indentId)!,department:i.department,requestedBy:i.requestedBy,issueDate:day(i.date),issueTime:i.time,issuedBy:i.issuedBy,status:i.status,remarks:i.remarks,appliedToStock:!!i.appliedToStock,lines:{create:i.lines.map((l,position)=>({position,itemId:item.get(l.itemId)!,batchNo:l.batch,qty:l.qty,approvedQty:l.approved??null,previousQty:l.previous??null}))}}})).id);
   await activity('issue',i.id,i.activity);
  }
  for(const r of data.returns){
   const row=await tx.csIssueReturn.create({data:{returnNo:r.id,issueId:issue.get(r.issueId)!,department:r.department,returnDate:day(r.date),returnTime:r.time,returnedBy:r.returnedBy,receivedBy:r.receivedBy,status:r.status,remarks:r.remarks,verificationNotes:r.verificationNotes,decision:r.decision??null,verifiedBy:r.verifiedBy??null,verifiedAt:optWall(r.verifiedAt),appliedToStock:!!r.appliedToStock}});
   for(const [position,l] of r.lines.entries())await tx.csIssueReturnLine.create({data:{returnId:row.id,position,itemId:item.get(l.itemId)!,batchNo:l.batch,qty:l.qty,allocations:{create:l.allocations.map((a,i)=>({position:i,condition:a.condition,qty:a.qty,reason:a.reason,remarks:a.remarks}))}}});
   await activity('return',r.id,r.activity);
  }
  for(const a of data.adjustments){
   await tx.csAdjustment.create({data:{adjustmentNo:a.id,adjustmentDate:day(a.date),location:a.location,itemId:item.get(a.itemId)!,batchNo:a.batch,systemStock:a.systemStock,physicalCount:a.physical,reason:a.reason,remarks:a.remarks,evidence:a.evidence??null,requestedBy:a.requestedBy,status:a.status,posted:a.posted,approvedBy:a.approvedBy??null,approvedAt:optWall(a.approvedAt),postedBy:a.postedBy??null,postedAt:optWall(a.postedAt),reviewRemarks:a.reviewRemarks,rejectionReason:a.rejectionReason,appliedToStock:!!a.appliedToStock}});
   await activity('adjustment',a.id,a.activity);
  }
  // Start document numbering after the seeded numbers.
  const numbers:[string,string[]][]=[['IND',data.indents.map(x=>x.id)],['PR',data.prs.map(x=>x.id)],['PO',data.pos.map(x=>x.id)],['GRN',data.grns.map(x=>x.id)],['ISS',data.issues.map(x=>x.id)],['IRT',data.returns.map(x=>x.id)],['ADJ',data.adjustments.map(x=>x.id)],['MOV',data.movements.map(x=>x.no)]];
  for(const [prefix,ids] of numbers){
   const byYear=new Map<string,number>();for(const id of ids){const [,year,n]=id.split('-');byYear.set(year,Math.max(byYear.get(year)??0,Number(n)))}
   for(const [year,max] of byYear)await tx.$executeRaw`INSERT INTO number_sequences (\`key\`, value) VALUES (${`cs:${prefix}:${year}`}, ${max}) ON DUPLICATE KEY UPDATE value = GREATEST(value, ${max})`;
  }
 },{timeout:60000});
 console.log('Central store seed complete.');
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>prisma.$disconnect());
