import type {z} from 'zod';
import {prisma,Prisma} from '../Database/prisma.js';
import {HttpError} from '../Utilities/HttpError.js';
import {nextValue,pad} from '../Utilities/NumberSequence.js';
import {fromWallClock,hospitalNow,hospitalToday,toDbDate,toWallClock} from '../Utilities/dates.js';
import {loadSnapshot} from './snapshot.js';
import * as R from './rules.js';
import type {Actor,Grn,GrnAllocation,Indent,IssueLine,Snapshot,StockIssue} from './types.js';
import type {adjustmentInput,grnInput,grnVerification,indentInput,issueInput,poInput,prInput,returnInput} from './validation.js';

type Tx=Prisma.TransactionClient;
type Result={id?:string;blockers?:string[]};
const nowWall=()=>fromWallClock(hospitalNow());
const nowTime=()=>nowWall().slice(11,16);
const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const displayDate=(iso:string)=>`${iso.slice(8,10)} ${months[Number(iso.slice(5,7))-1]} ${iso.slice(0,4)}`;
const signed=(n:number)=>n>0?`+${n}`:n<0?`−${Math.abs(n)}`:'0';
const dbDate=(iso:string)=>iso?toDbDate(iso):null;
const invalid=(errors:string[])=>{if(errors.length)throw HttpError.badRequest(errors[0],{errors})};
const conflict=(message:string)=>{throw HttpError.conflict(message)};

/** Runs a mutation in one serializable transaction against a fresh snapshot. */
async function run(fn:(tx:Tx,s:Snapshot)=>Promise<Result|void>):Promise<Result>{
 return (await prisma.$transaction(async tx=>fn(tx,await loadSnapshot(tx)),{isolationLevel:Prisma.TransactionIsolationLevel.Serializable,timeout:20000}))??{};
}
/** Next display number (PREFIX-YYYY-NNNN), never below numbers already in use. */
async function nextNo(tx:Tx,prefix:string,existing:string[]){
 const year=hospitalToday().slice(0,4),key=`cs:${prefix}:${year}`;
 const max=Math.max(0,...existing.filter(n=>n.startsWith(`${prefix}-${year}-`)).map(n=>Number(n.slice(-4))||0));
 let value=await nextValue(tx,key,max+1);
 while(value<=max)value=await nextValue(tx,key);
 return `${prefix}-${year}-${pad(value,4)}`;
}
async function itemMap(tx:Tx,codes:string[]){
 const rows=await tx.csItem.findMany({where:{code:{in:[...new Set(codes)]},isActive:true}});
 const map=new Map(rows.map(r=>[r.code,r]));
 for(const c of codes)if(!map.has(c))throw HttpError.badRequest(`${c} is not an active Item Master record.`);
 return map;
}
async function vendorRow(tx:Tx,name:string){const v=await tx.csVendor.findFirst({where:{name,isActive:true}});if(!v)throw HttpError.badRequest('Select an existing vendor.');return v}
async function log(tx:Tx,type:string,no:string,actor:Actor,entries:{activity:string;details:string;at?:string}[]){
 const start=await tx.csActivity.count({where:{entityType:type,entityNo:no}});
 await tx.csActivity.createMany({data:entries.map((e,i)=>({entityType:type,entityNo:no,position:start+i,at:toWallClock(e.at??nowWall()),activity:e.activity,staff:actor.name,details:e.details,actorId:actor.id}))});
}
async function saleableNow(tx:Tx,itemDbId:string,today:string){
 const item=await tx.csItem.findUniqueOrThrow({where:{id:itemDbId}});
 if(!item.batchTracked)return item.stockWithoutBatch;
 const sum=await tx.csBatch.aggregate({_sum:{availableQty:true},where:{itemId:itemDbId,blocked:false,expiryDate:{gte:toDbDate(today)}}});
 return sum._sum.availableQty??0;
}
type MovementInput={refKey:string;itemDbId:string;at:string;type:string;reference:string;qtyIn:number;qtyOut:number;by:string;source:string;remarks:string;batch?:string;expiry?:string;location?:string;sourceRef?:string};
/** Writes one ledger row after the stock change; the ref key keeps postings idempotent. */
async function addMovement(tx:Tx,s:Snapshot,m:MovementInput){
 if(await tx.csMovement.findUnique({where:{refKey:m.refKey}}))throw HttpError.conflict('This transaction is already posted.');
 const balance=await saleableNow(tx,m.itemDbId,s.today);
 const movementNo=await nextNo(tx,'MOV',s.movements.map(x=>x.no));
 await tx.csMovement.create({data:{refKey:m.refKey,movementNo,itemId:m.itemDbId,movedAt:toWallClock(m.at),type:m.type,reference:m.reference,qtyIn:m.qtyIn,qtyOut:m.qtyOut,balance,performedBy:m.by,source:m.source.slice(0,255),remarks:m.remarks.slice(0,500),batchNo:m.batch||null,expiryDate:m.expiry?toDbDate(m.expiry):null,location:m.location??null,sourceRef:m.sourceRef??null}});
}
async function changeStock(tx:Tx,item:{id:string;batchTracked:boolean;name:string},batch:string,delta:number){
 if(item.batchTracked){
  const row=await tx.csBatch.findUnique({where:{itemId_batchNo:{itemId:item.id,batchNo:batch}}});
  if(!row)throw HttpError.badRequest(`Batch ${batch} does not exist for ${item.name}.`);
  const updated=await tx.csBatch.updateMany({where:{id:row.id,...(delta<0?{availableQty:{gte:-delta}}:{})},data:{availableQty:delta<0?{decrement:-delta}:{increment:delta}}});
  if(!updated.count)throw HttpError.conflict(`Batch ${batch} no longer has enough stock. Refresh and try again.`);
 }else{
  const updated=await tx.csItem.updateMany({where:{id:item.id,...(delta<0?{stockWithoutBatch:{gte:-delta}}:{})},data:{stockWithoutBatch:delta<0?{decrement:-delta}:{increment:delta}}});
  if(!updated.count)throw HttpError.conflict(`${item.name} no longer has enough stock. Refresh and try again.`);
 }
}
const uniqueItems=(lines:{itemId:string}[],label='item')=>new Set(lines.map(l=>l.itemId)).size===lines.length?[]:[`Each ${label} can be added only once.`];

// ─── Department indents ─────────────────────────────────────────────────────
type IndentData=z.infer<typeof indentInput>;
function indentErrors(s:Snapshot,d:IndentData,date:string){
 const e:string[]=[];
 if(!d.department)e.push('Select the requesting department.');
 if(d.requiredBy<date)e.push('Required-by date cannot be before the indent date.');
 if(!d.items.length)e.push('Add at least one requested item.');
 if(d.items.some(l=>l.requested<=0))e.push('Enter a requested quantity greater than zero for each item.');
 return [...e,...uniqueItems(d.items)];
}
export const indents={
 save:(actor:Actor,no:string|undefined,d:IndentData,submit:boolean)=>run(async(tx,s)=>{
  const existing=no?s.indents.find(i=>i.id===no):undefined;
  if(no&&!existing)throw HttpError.notFound('Indent');
  if(existing&&existing.status!=='Draft')conflict('Only draft indents can be edited.');
  const date=existing?.date??s.today;invalid(indentErrors(s,d,date));
  const items=await itemMap(tx,d.items.map(l=>l.itemId));
  const id=existing?.id??await nextNo(tx,'IND',s.indents.map(i=>i.id));
  const header={department:d.department,requestedBy:existing?.requestedBy??actor.name,priority:d.priority,requiredBy:toDbDate(d.requiredBy),status:submit?'Submitted':'Draft',purpose:d.purpose,updatedById:actor.id};
  const lines=d.items.map((l,position)=>({position,itemId:items.get(l.itemId)!.id,requestedQty:l.requested,remarks:l.remarks}));
  if(existing){const row=await tx.csIndent.update({where:{indentNo:id},data:header});await tx.csIndentItem.deleteMany({where:{indentId:row.id}});await tx.csIndentItem.createMany({data:lines.map(l=>({...l,indentId:row.id}))})}
  else await tx.csIndent.create({data:{...header,indentNo:id,indentDate:toDbDate(date),createdById:actor.id,items:{create:lines}}});
  await log(tx,'indent',id,actor,[{activity:existing?'Draft updated':'Created / Draft saved',details:'Draft saved; no stock reserved.'},...(submit?[{activity:'Submitted',details:'Request sent to Central Store review.'}]:[])]);
  return {id};
 }),
 submit:(actor:Actor,no:string)=>run(async(tx,s)=>{
  const i=s.indents.find(x=>x.id===no);if(!i)throw HttpError.notFound('Indent');
  if(i.status!=='Draft')conflict('Only draft indents can be submitted.');
  invalid(indentErrors(s,{department:i.department,requiredBy:i.requiredBy,priority:i.priority as IndentData['priority'],purpose:i.purpose,items:i.items.map(l=>({itemId:l.itemId,requested:l.requested,remarks:l.remarks}))},i.date));
  await tx.csIndent.update({where:{indentNo:no},data:{status:'Submitted',updatedById:actor.id}});
  await log(tx,'indent',no,actor,[{activity:'Submitted',details:'Request sent to Central Store review.'}]);
  return {id:no};
 }),
 decision:(actor:Actor,no:string,d:{approve:boolean;lines:{itemId:string;approved:number}[];reason:string})=>run(async(tx,s)=>{
  const i=s.indents.find(x=>x.id===no);if(!i)throw HttpError.notFound('Indent');
  if(!['Submitted','Under Review'].includes(i.status))conflict('Only submitted indents can be reviewed.');
  if(!d.approve&&!d.reason.trim())throw HttpError.badRequest('Enter a rejection reason.');
  if(d.approve){
   if(d.lines.length!==i.items.length||new Set(d.lines.map(l=>l.itemId)).size!==i.items.length||d.lines.some(l=>!i.items.some(x=>x.itemId===l.itemId)||!Number.isInteger(l.approved)||l.approved<0||l.approved>(i.items.find(x=>x.itemId===l.itemId)?.requested??0))||!d.lines.some(l=>l.approved>0))throw HttpError.badRequest('Review each requested item and approve a valid quantity.');
   const ids=await itemMap(tx,d.lines.map(l=>l.itemId));const header=await tx.csIndent.findUniqueOrThrow({where:{indentNo:no}});
   for(const l of d.lines)await tx.csIndentItem.update({where:{indentId_itemId:{indentId:header.id,itemId:ids.get(l.itemId)!.id}},data:{approvedQty:l.approved}});
  }
  await tx.csIndent.update({where:{indentNo:no},data:{status:d.approve?'Approved':'Rejected',updatedById:actor.id}});
  await log(tx,'indent',no,actor,[{activity:d.approve?'Reviewed / Approved':'Rejected',details:d.approve?d.lines.map(l=>l.itemId+': '+l.approved+' approved').join('; ')+(d.reason?' · '+d.reason:''):d.reason}]);
  return {id:no};
 }),
 remove:(actor:Actor,no:string)=>run(async(tx,s)=>{
  const i=s.indents.find(x=>x.id===no);if(!i)throw HttpError.notFound('Indent');
  if(i.status!=='Draft')conflict('Only draft indents can be deleted.');
  await tx.csIndent.delete({where:{indentNo:no}});
  await tx.csActivity.deleteMany({where:{entityType:'indent',entityNo:no}});
 })
};

// ─── Purchase requests ──────────────────────────────────────────────────────
type PrData=z.infer<typeof prInput>;
function prErrors(d:PrData,date:string){
 const e:string[]=[];
 if(d.requiredBy<date)e.push('Required-by date cannot be before the request date.');
 if(!d.items.length)e.push('Add at least one requested item.');
 if(d.items.some(l=>l.requested<=0))e.push('Enter a requested quantity greater than zero for each item.');
 return [...e,...uniqueItems(d.items)];
}
export const purchaseRequests={
 save:(actor:Actor,no:string|undefined,d:PrData,submit:boolean)=>run(async(tx,s)=>{
  const existing=no?s.prs.find(p=>p.id===no):undefined;
  if(no&&!existing)throw HttpError.notFound('Purchase request');
  if(existing&&existing.status!=='Draft')conflict('Only draft purchase requests can be edited.');
  const date=existing?.date??s.today;invalid(prErrors(d,date));
  const items=await itemMap(tx,d.items.map(l=>l.itemId));
  const id=existing?.id??await nextNo(tx,'PR',s.prs.map(p=>p.id));
  const header={requiredBy:toDbDate(d.requiredBy),requestedBy:existing?.requestedBy??actor.name,priority:d.priority,source:d.source,remarks:d.remarks,status:submit?'Submitted':'Draft',review:null,linkedPoNo:null,updatedById:actor.id};
  const lines=d.items.map((l,position)=>({position,itemId:items.get(l.itemId)!.id,requestedQty:l.requested,unitCost:l.unitCost==null?null:new Prisma.Decimal(l.unitCost),remarks:l.remarks}));
  if(existing){const row=await tx.csPurchaseRequest.update({where:{prNo:id},data:header});await tx.csPurchaseRequestItem.deleteMany({where:{prId:row.id}});await tx.csPurchaseRequestItem.createMany({data:lines.map(l=>({...l,prId:row.id}))})}
  else await tx.csPurchaseRequest.create({data:{...header,prNo:id,requestDate:toDbDate(date),createdById:actor.id,items:{create:lines}}});
  await log(tx,'pr',id,actor,[{activity:existing?'Draft updated':'Draft saved',details:'Request saved; stock unchanged.'},...(submit?[{activity:'Submitted',details:'Sent for review.'}]:[])]);
  return {id};
 }),
 submit:(actor:Actor,no:string)=>run(async(tx,s)=>{
  const p=s.prs.find(x=>x.id===no);if(!p)throw HttpError.notFound('Purchase request');
  if(p.status!=='Draft')conflict('Only draft purchase requests can be submitted.');
  invalid(prErrors({requiredBy:p.requiredBy,priority:p.priority as PrData['priority'],source:p.source as PrData['source'],remarks:p.remarks,items:p.items.map(l=>({itemId:l.itemId,requested:l.requested,unitCost:l.unitCost,remarks:l.remarks}))},p.date));
  await tx.csPurchaseRequest.update({where:{prNo:no},data:{status:'Submitted',updatedById:actor.id}});
  await log(tx,'pr',no,actor,[{activity:'Submitted',details:'Sent for review.'}]);
  return {id:no};
 }),
 remove:(actor:Actor,no:string)=>run(async(tx,s)=>{
  const p=s.prs.find(x=>x.id===no);if(!p)throw HttpError.notFound('Purchase request');
  if(p.status!=='Draft')conflict('Only draft purchase requests can be deleted.');
  await tx.csPurchaseRequest.delete({where:{prNo:no}});
  await tx.csActivity.deleteMany({where:{entityType:'pr',entityNo:no}});
 }),
 review:(actor:Actor,no:string,approve:boolean)=>run(async(tx,s)=>{
  const p=s.prs.find(x=>x.id===no);if(!p)throw HttpError.notFound('Purchase request');
  if(p.status!=='Submitted'&&p.status!=='Under Review')conflict('Only submitted purchase requests can be reviewed.');
  const at=nowWall();
  const row=await tx.csPurchaseRequest.update({where:{prNo:no},data:{status:approve?'Approved':'Rejected',review:`${approve?'Approved':'Rejected'} · ${actor.name} · ${displayDate(at)}, ${at.slice(11,16)}`,updatedById:actor.id}});
  for(const l of await tx.csPurchaseRequestItem.findMany({where:{prId:row.id}}))await tx.csPurchaseRequestItem.update({where:{id:l.id},data:{approvedQty:approve?l.requestedQty:0}});
  await log(tx,'pr',no,actor,[{activity:approve?'Approved':'Rejected',details:approve?R.qtyText(s,p.items.map(l=>({itemId:l.itemId,qty:l.requested})))+' approved.':'Request rejected; stock unchanged.',at}]);
  return {id:no};
 })
};

// ─── Purchase orders ────────────────────────────────────────────────────────
type PoData=z.infer<typeof poInput>;
const poFlow={'Pending Approval':{from:'Draft',activity:'Submitted for approval',details:'Awaiting authorised approval.'},Approved:{from:'Pending Approval',activity:'PO approved',details:'Authorized approval recorded.'},'Sent to Vendor':{from:'Approved',activity:'Sent to Vendor',details:'Order history retained.'}} as const;
export const purchaseOrders={
 save:(actor:Actor,no:string|undefined,d:PoData,submit:boolean)=>run(async(tx,s)=>{
  const existing=no?s.pos.find(p=>p.id===no):undefined;
  if(no&&!existing)throw HttpError.notFound('Purchase order');
  if(existing&&existing.status!=='Draft')conflict('Only draft purchase orders can be edited.');
  const date=existing?.date??s.today,linkedPr=existing?existing.linkedPr:d.linkedPr;
  const e:string[]=[];
  if(d.expected<date)e.push('Expected delivery cannot be before the PO date.');
  if(!d.items.length)e.push('Add at least one order item.');
  if(d.items.some(l=>l.ordered<=0||l.unitPrice<=0))e.push('Enter an ordered quantity and unit price greater than zero for each item.');
  if(d.items.some(l=>l.discount>l.ordered*l.unitPrice))e.push('Discount cannot exceed the line value.');
  const pr=!existing&&linkedPr?s.prs.find(p=>p.id===linkedPr):undefined;
  if(!existing&&linkedPr&&(!pr||pr.status!=='Approved'))e.push(`${linkedPr} is not an approved purchase request awaiting conversion.`);
  invalid([...e,...uniqueItems(d.items)]);
  const vendor=await vendorRow(tx,d.vendor),items=await itemMap(tx,d.items.map(l=>l.itemId));
  const id=existing?.id??await nextNo(tx,'PO',s.pos.map(p=>p.id));
  const header={vendorId:vendor.id,linkedPrNo:linkedPr??null,expectedDate:toDbDate(d.expected),location:d.location,notes:d.notes,status:submit?'Pending Approval':'Draft',updatedById:actor.id};
  const lines=d.items.map((l,position)=>({position,itemId:items.get(l.itemId)!.id,orderedQty:l.ordered,unitPrice:new Prisma.Decimal(l.unitPrice),discount:new Prisma.Decimal(l.discount),taxPct:new Prisma.Decimal(l.taxPct)}));
  if(existing){const row=await tx.csPurchaseOrder.update({where:{poNo:id},data:header});await tx.csPurchaseOrderItem.deleteMany({where:{poId:row.id}});await tx.csPurchaseOrderItem.createMany({data:lines.map(l=>({...l,poId:row.id}))})}
  else await tx.csPurchaseOrder.create({data:{...header,poNo:id,poDate:toDbDate(date),paymentTerms:'Not configured',createdById:actor.id,items:{create:lines}}});
  await log(tx,'po',id,actor,[{activity:existing?'Draft updated':'Draft saved',details:linkedPr?`Created from ${linkedPr}.`:'Manual PO created.'},...(submit?[{activity:poFlow['Pending Approval'].activity,details:poFlow['Pending Approval'].details}]:[])]);
  // Converted requests keep the linked PO so the same order is not created twice.
  if(pr){await tx.csPurchaseRequest.update({where:{prNo:pr.id},data:{status:'Converted to PO',linkedPoNo:id,updatedById:actor.id}});await log(tx,'pr',pr.id,actor,[{activity:'Converted to PO',details:`Linked to ${id}.`}])}
  return {id};
 }),
 advance:(actor:Actor,no:string,to:keyof typeof poFlow)=>run(async(tx,s)=>{
  const p=s.pos.find(x=>x.id===no);if(!p)throw HttpError.notFound('Purchase order');
  const step=poFlow[to];if(p.status!==step.from)conflict(`${no} is ${p.status}; it cannot move to ${to}.`);
  await tx.csPurchaseOrder.update({where:{poNo:no},data:{status:to,updatedById:actor.id}});
  await log(tx,'po',no,actor,[{activity:step.activity,details:step.details}]);
  return {id:no};
 })
};

// ─── Goods receipts ─────────────────────────────────────────────────────────
type GrnData=z.infer<typeof grnInput>;
type Verification=z.infer<typeof grnVerification>;
const grnLineData=(l:GrnAllocation,position:number,itemDbId:string)=>({position,itemId:itemDbId,batchNo:l.batch.trim(),deliveredQty:l.delivered,freeQty:l.free,mfgDate:dbDate(l.mfg),expiryDate:dbDate(l.expiry),storage:l.storage,remarks:l.remarks,rate:l.rate==null?null:new Prisma.Decimal(l.rate),acceptedQty:l.accepted??null,rejectedQty:l.rejected??null,quarantinedQty:l.quarantined??null,notes:l.notes});
async function replaceGrnLines(tx:Tx,grnDbId:string,lines:GrnAllocation[]){
 const items=await itemMap(tx,lines.map(l=>l.itemId));
 await tx.csGrnLine.deleteMany({where:{grnId:grnDbId}});
 await tx.csGrnLine.createMany({data:lines.map((l,i)=>({...grnLineData(l,i,items.get(l.itemId)!.id),grnId:grnDbId}))});
}
/** Inspection may only change accept / reject / hold quantities and notes of the recorded allocations. */
function mergeInspection(g:Grn,v:Verification):Grn{
 if(v.lines.length!==g.lines.length||v.lines.some((l,i)=>l.itemId!==g.lines[i].itemId||l.batch.trim()!==g.lines[i].batch||l.delivered!==g.lines[i].delivered))throw HttpError.badRequest('Receipt allocations changed. Edit the receipt before verifying.');
 return {...g,verificationRemarks:v.verificationRemarks,qtyCheck:v.qtyCheck,policyCheck:v.policyCheck,lines:g.lines.map((l,i)=>({...l,accepted:v.lines[i].accepted,rejected:v.lines[i].rejected,quarantined:v.lines[i].quarantined,notes:v.lines[i].notes}))};
}
async function writeInspection(tx:Tx,g:Grn,status:string,extra:Prisma.CsGrnUpdateInput={}){
 const row=await tx.csGrn.update({where:{grnNo:g.id},data:{status,verificationRemarks:g.verificationRemarks,qtyCheck:g.qtyCheck,policyCheck:g.policyCheck,...extra}});
 const lines=await tx.csGrnLine.findMany({where:{grnId:row.id},orderBy:{position:'asc'}});
 for(const [i,l] of lines.entries())await tx.csGrnLine.update({where:{id:l.id},data:{acceptedQty:g.lines[i].accepted??null,rejectedQty:g.lines[i].rejected??null,quarantinedQty:g.lines[i].quarantined??null,notes:g.lines[i].notes}});
}
export const grns={
 save:(actor:Actor,no:string|undefined,d:GrnData,submit:boolean)=>run(async(tx,s)=>{
  const existing=no?s.grns.find(g=>g.id===no):undefined;
  if(no&&!existing)throw HttpError.notFound('GRN');
  if(existing&&existing.status!=='Draft'&&existing.status!=='Submitted')conflict('Only draft or submitted receipts can be edited.');
  const type=existing?.type??d.type,poId=type==='Against PO'?existing?.poId??d.poId:undefined;
  const po=poId?s.pos.find(p=>p.id===poId):undefined;
  if(type==='Against PO'&&(!po||(!existing&&!R.receivablePo(po,s.grns))))throw HttpError.badRequest('Select an eligible approved purchase order.');
  const vendor=po?.vendor??d.vendor;
  if(!vendor)throw HttpError.badRequest('Select the vendor.');
  const data:GrnData={...d,type,poId,vendor,lines:submit?d.lines.filter(l=>l.delivered>0).map(l=>({...l,batch:l.batch.trim()})):d.lines};
  if(submit)invalid(R.receiptErrors(s,data,po,existing?.id));
  const vendorDb=await vendorRow(tx,vendor),poDb=po?await tx.csPurchaseOrder.findUniqueOrThrow({where:{poNo:po.id}}):null;
  const keep=!!existing&&existing.status!=='Draft';
  const id=existing?.id??await nextNo(tx,'GRN',s.grns.map(g=>g.id));
  const header={receiptType:type,receivedAt:toWallClock(d.at),poId:poDb?.id??null,vendorId:vendorDb.id,store:d.store,location:d.location,challanNo:d.challan,challanDate:dbDate(d.challanDate),invoiceNo:d.invoiceNo,invoiceDate:dbDate(d.invoiceDate),receivedBy:existing?.receivedBy??actor.name,documentName:d.document??null,remarks:d.remarks,directReason:type==='Direct GRN'?d.directReason??null:null,authRef:type==='Direct GRN'?d.authRef??null:null,authDocs:type==='Direct GRN'?d.authDocs??null:null,status:submit?(keep?existing!.status:'Submitted'):'Draft',updatedById:actor.id};
  let grnDbId:string;
  if(existing)grnDbId=(await tx.csGrn.update({where:{grnNo:id},data:header})).id;
  else grnDbId=(await tx.csGrn.create({data:{...header,grnNo:id,recordedAt:toWallClock(nowWall()),verificationRemarks:'',qtyCheck:'Review required',policyCheck:'Confirm configured requirements',createdById:actor.id}})).id;
  await replaceGrnLines(tx,grnDbId,data.lines);
  await log(tx,'grn',id,actor,[{activity:submit&&!keep?'Delivery recorded':existing?'Receipt updated':'Draft saved',details:submit?'None · submitted for verification':'None · draft receipt'}]);
  if(submit&&!keep&&po)await log(tx,'po',po.id,actor,[{activity:'Delivery recorded',details:`${id} awaiting verification.`}]);
  return {id};
 }),
 saveVerification:(actor:Actor,no:string,v:Verification)=>run(async(tx,s)=>{
  const g=s.grns.find(x=>x.id===no);if(!g)throw HttpError.notFound('GRN');
  if(!['Submitted','Under Verification','Pending Approval'].includes(g.status))conflict('This receipt is not open for verification.');
  await writeInspection(tx,mergeInspection(g,v),g.status==='Submitted'?'Under Verification':g.status);
  await log(tx,'grn',no,actor,[{activity:'Inspection saved',details:'None · under verification'}]);
  return {id:no};
 }),
 submitForApproval:(actor:Actor,no:string,v:Verification)=>run(async(tx,s)=>{
  const g=s.grns.find(x=>x.id===no);if(!g)throw HttpError.notFound('GRN');
  if(!['Submitted','Under Verification'].includes(g.status))conflict('Only receipts under verification can be submitted for approval.');
  const next=mergeInspection(g,v),blockers=R.postingBlockers(s,next,s.pos.find(p=>p.id===g.poId));
  if(blockers.length){await writeInspection(tx,next,'Under Verification');return {id:no,blockers}}
  const at=nowWall();
  await writeInspection(tx,next,'Pending Approval',{verifiedBy:actor.name,verifiedAt:toWallClock(at)});
  await log(tx,'grn',no,actor,[{activity:'Verified',details:'None · pending approval',at}]);
  return {id:no,blockers:[]};
 }),
 post:(actor:Actor,no:string)=>run(async(tx,s)=>{
  const g=s.grns.find(x=>x.id===no);if(!g)throw HttpError.notFound('GRN');
  if(g.status!=='Pending Approval')conflict('Only verified GRNs pending approval can be posted.');
  const po=s.pos.find(p=>p.id===g.poId);invalid(R.postingBlockers(s,g,po));
  const at=nowWall(),items=await itemMap(tx,g.lines.map(l=>l.itemId)),accepted=R.qtyText(s,g.lines.map(l=>({itemId:l.itemId,qty:l.accepted??0})));
  for(const [n,l] of g.lines.entries()){
   const item=items.get(l.itemId)!,qty=l.accepted??0;if(qty<=0)continue;
   if(item.batchTracked)await tx.csBatch.create({data:{itemId:item.id,batchNo:l.batch,receivedQty:l.delivered,acceptedQty:qty,availableQty:qty,expiryDate:toDbDate(l.expiry),manufacturedDate:dbDate(l.mfg),supplier:g.vendor,grnNo:g.id,grnPostedDate:toDbDate(at),location:g.store}});
   else await changeStock(tx,item,'',qty);
   await addMovement(tx,s,{refKey:`MV-${g.id}-${n}`,itemDbId:item.id,at,type:'Stock Receipt (GRN)',reference:g.id,qtyIn:qty,qtyOut:0,by:actor.name,source:`${g.vendor}${item.batchTracked?' · Batch '+l.batch:''}`,remarks:(l.rejected||l.quarantined)?`${l.rejected??0} rejected and ${l.quarantined??0} quarantined excluded from usable stock.`:'Received and accepted.',batch:item.batchTracked?l.batch:undefined,expiry:item.batchTracked?l.expiry:undefined,location:g.store,sourceRef:g.poId??g.authRef});
  }
  await tx.csGrn.update({where:{grnNo:no},data:{status:'Posted',postedBy:actor.name,postedAt:toWallClock(at),appliedToStock:true,updatedById:actor.id}});
  await log(tx,'grn',no,actor,[{activity:'Approved and posted',details:`${accepted} added to usable stock`,at}]);
  if(po){const after=s.grns.map(x=>x.id===no?{...x,status:'Posted'}:x),full=po.items.every(l=>R.acceptedFor(after,po.id,l.itemId)>=l.ordered);await log(tx,'po',po.id,actor,[{activity:full?'Receipt completed':'Partial receipt posted',details:`${no}; ${accepted} accepted.`,at}])}
  return {id:no};
 })
};

// ─── Stock issues ───────────────────────────────────────────────────────────
type IssueData=z.infer<typeof issueInput>;
async function postIssue(tx:Tx,s:Snapshot,actor:Actor,issue:StockIssue,indent:Indent){
 const lines:IssueLine[]=issue.lines.filter(l=>l.qty>0).map(l=>{const line=indent.items.find(i=>i.itemId===l.itemId);return {...l,approved:line?.approved??0,previous:line?.issued??0}});
 const items=await itemMap(tx,lines.map(l=>l.itemId)),at=`${issue.date}T${issue.time}`,text=R.qtyText(s,lines);
 for(const [n,l] of lines.entries()){
  const item=items.get(l.itemId)!;
  await changeStock(tx,item,l.batch,-l.qty);
  await addMovement(tx,s,{refKey:`MV-${issue.id}-${n}`,itemDbId:item.id,at,type:'Stock Issue',reference:issue.id,qtyIn:0,qtyOut:l.qty,by:issue.issuedBy,source:`${issue.department} · Indent ${indent.id}${l.batch?' · Batch '+l.batch:''}`,remarks:'Issued against approved indent.',batch:l.batch||undefined,expiry:s.batches.find(b=>b.itemId===l.itemId&&b.id===l.batch)?.expiry,location:'Central Store',sourceRef:indent.id});
 }
 const issued=indent.items.map(l=>({...l,issued:(l.issued??0)+lines.filter(x=>x.itemId===l.itemId).reduce((n,x)=>n+x.qty,0)}));
 const full=issued.every(l=>R.remainingOf(l)===0),status=full?'Issued':'Partially Issued';
 const issueRow=await tx.csStockIssue.update({where:{issueNo:issue.id},data:{status,issueTime:issue.time,issuedBy:issue.issuedBy,appliedToStock:true,updatedById:actor.id}});
 await tx.csStockIssueLine.deleteMany({where:{issueId:issueRow.id}});
 await tx.csStockIssueLine.createMany({data:lines.map((l,position)=>({issueId:issueRow.id,position,itemId:items.get(l.itemId)!.id,batchNo:l.batch,qty:l.qty,approvedQty:l.approved??null,previousQty:l.previous??null}))});
 await log(tx,'issue',issue.id,actor,[{activity:'Issue confirmed',details:`${text} issued; batch ledger references retained`,at}]);
 const indentRow=await tx.csIndent.update({where:{indentNo:indent.id},data:{status,linkedIssue:`${issue.id} · Confirmed ${displayDate(issue.date)}`,updatedById:actor.id}});
 for(const l of issued)await tx.csIndentItem.updateMany({where:{indentId:indentRow.id,item:{code:l.itemId}},data:{issuedQty:l.issued}});
 await log(tx,'indent',indent.id,actor,[{activity:status,details:`Confirmed issue ${issue.id}: ${text}.${full?' All approved quantities issued.':' Approved quantities remain.'}`,at}]);
}
export const issues={
 save:(actor:Actor,no:string|undefined,d:IssueData,confirm:boolean)=>run(async(tx,s)=>{
  const existing=no?s.issues.find(i=>i.id===no):undefined;
  if(no&&!existing)throw HttpError.notFound('Stock issue');
  if(existing&&existing.status!=='Draft')conflict('Only draft issues can be edited.');
  const indent=s.indents.find(i=>i.id===(existing?.indentId??d.indentId));
  if(!indent||(!existing&&!R.issuableIndent(indent)))throw HttpError.badRequest('Select an approved indent with quantities still due.');
  const lines=confirm?d.lines.filter(l=>l.qty>0):d.lines;
  if(confirm)invalid(R.issueErrors(s,indent,lines,d.date));
  else if(d.date>s.today)throw HttpError.badRequest('Issue date cannot be in the future.');
  const items=await itemMap(tx,lines.map(l=>l.itemId));
  const indentDb=await tx.csIndent.findUniqueOrThrow({where:{indentNo:indent.id}});
  const id=existing?.id??await nextNo(tx,'ISS',s.issues.map(i=>i.id)),time=nowTime();
  const header={department:indent.department,requestedBy:existing?.requestedBy??indent.requestedBy,issueDate:toDbDate(d.date),issueTime:time,issuedBy:actor.name,status:'Draft',remarks:d.remarks,updatedById:actor.id};
  const lineData=lines.map((l,position)=>({position,itemId:items.get(l.itemId)!.id,batchNo:l.batch,qty:l.qty}));
  if(existing){const row=await tx.csStockIssue.update({where:{issueNo:id},data:header});await tx.csStockIssueLine.deleteMany({where:{issueId:row.id}});await tx.csStockIssueLine.createMany({data:lineData.map(l=>({...l,issueId:row.id}))})}
  else await tx.csStockIssue.create({data:{...header,issueNo:id,indentId:indentDb.id,createdById:actor.id,lines:{create:lineData}}});
  await log(tx,'issue',id,actor,[{activity:existing?'Draft updated':'Draft saved',details:'No inventory effect'}]);
  if(confirm)await postIssue(tx,s,actor,{id,indentId:indent.id,department:indent.department,requestedBy:header.requestedBy,date:d.date,time,issuedBy:actor.name,status:'Draft',remarks:d.remarks,lines,activity:[]},indent);
  return {id};
 }),
 confirm:(actor:Actor,no:string)=>run(async(tx,s)=>{
  const issue=s.issues.find(i=>i.id===no);if(!issue)throw HttpError.notFound('Stock issue');
  if(issue.status!=='Draft')conflict('Only draft issues can be confirmed.');
  const indent=s.indents.find(i=>i.id===issue.indentId),lines=issue.lines.filter(l=>l.qty>0);
  invalid(R.issueErrors(s,indent,lines,issue.date));
  await postIssue(tx,s,actor,{...issue,lines,time:nowTime(),issuedBy:actor.name},indent!);
  return {id:no};
 }),
 cancel:(actor:Actor,no:string)=>run(async(tx,s)=>{
  const issue=s.issues.find(i=>i.id===no);if(!issue)throw HttpError.notFound('Stock issue');
  if(issue.status!=='Draft')conflict('Only draft issues can be cancelled.');
  await tx.csStockIssue.update({where:{issueNo:no},data:{status:'Cancelled',updatedById:actor.id}});
  await log(tx,'issue',no,actor,[{activity:'Draft cancelled',details:'No inventory effect'}]);
  return {id:no};
 })
};

// ─── Issue returns ──────────────────────────────────────────────────────────
type ReturnData=z.infer<typeof returnInput>;
export const returns={
 save:(actor:Actor,no:string|undefined,d:ReturnData,submit:boolean)=>run(async(tx,s)=>{
  const existing=no?s.returns.find(r=>r.id===no):undefined;
  if(no&&!existing)throw HttpError.notFound('Issue return');
  if(existing&&existing.status!=='Draft')conflict('Only draft returns can be edited.');
  const issue=s.issues.find(i=>i.id===(existing?.issueId??d.issueId));
  if(!issue||!R.isConfirmedIssue(issue))throw HttpError.badRequest('Select a confirmed original issue.');
  const lines=submit?d.lines.filter(l=>l.qty>0).map(l=>({...l,allocations:l.allocations.filter(a=>a.qty>0)})):d.lines;
  const e:string[]=[];
  for(const l of d.lines)if(!issue.lines.some(x=>x.itemId===l.itemId&&x.batch===l.batch))e.push(`${l.itemId} ${l.batch} was not issued on ${issue.id}.`);
  if(submit){
   if(!d.date)e.push('Enter the return date.');else if(d.date>s.today)e.push('Return date cannot be in the future.');else if(d.date<issue.date)e.push('Return date cannot be before the original issue date.');
   if(!d.returnedBy.trim())e.push('Enter who returned the goods.');
   if(!lines.length)e.push('Enter a return quantity for at least one item.');
   lines.forEach(l=>{const name=R.itemName(s,l.itemId),max=R.issuedFor(issue,l.itemId,l.batch)-R.returnedFor(s.returns,issue.id,l.itemId,l.batch,existing?.id);if(l.qty>max)e.push(`${name}: return quantity exceeds the returnable balance (${max}).`);if(l.allocations.reduce((n,a)=>n+a.qty,0)!==l.qty)e.push(`${name}: condition quantities must total the return quantity.`);if(l.allocations.some(a=>a.qty>0&&!a.reason.trim()))e.push(`${name}: enter a return reason for each condition.`)});
  }
  invalid([...new Set(e)]);
  const items=await itemMap(tx,lines.map(l=>l.itemId)),issueDb=await tx.csStockIssue.findUniqueOrThrow({where:{issueNo:issue.id}});
  const id=existing?.id??await nextNo(tx,'IRT',s.returns.map(r=>r.id));
  const header={department:issue.department,returnDate:toDbDate(d.date),returnTime:existing?.time??nowTime(),returnedBy:d.returnedBy,receivedBy:existing?.receivedBy??actor.name,status:submit?'Pending Verification':'Draft',remarks:d.remarks,verificationNotes:'',updatedById:actor.id};
  let returnDbId:string;
  if(existing){returnDbId=(await tx.csIssueReturn.update({where:{returnNo:id},data:header})).id;await tx.csIssueReturnLine.deleteMany({where:{returnId:returnDbId}})}
  else returnDbId=(await tx.csIssueReturn.create({data:{...header,returnNo:id,issueId:issueDb.id,createdById:actor.id}})).id;
  for(const [position,l] of lines.entries())await tx.csIssueReturnLine.create({data:{returnId:returnDbId,position,itemId:items.get(l.itemId)!.id,batchNo:l.batch,qty:l.qty,allocations:{create:l.allocations.map((a,i)=>({position:i,condition:a.condition,qty:a.qty,reason:a.reason,remarks:a.remarks}))}}});
  await log(tx,'return',id,actor,[{activity:submit?'Return submitted':existing?'Draft updated':'Draft saved',details:submit?'None; pending inspection':'None; draft return'}]);
  return {id};
 }),
 verify:(actor:Actor,no:string,decision:'Accept'|'Partially Accept'|'Reject',notes:string)=>run(async(tx,s)=>{
  const r=s.returns.find(x=>x.id===no);if(!r)throw HttpError.notFound('Issue return');
  if(r.status!=='Pending Verification')conflict('Only returns pending verification can be verified.');
  if(!notes.trim())throw HttpError.badRequest('Enter verification notes before completing the inspection.');
  const issue=s.issues.find(i=>i.id===r.issueId);
  if(!issue||!R.isConfirmedIssue(issue))throw HttpError.badRequest('The original issue is not a confirmed issue.');
  for(const l of r.lines)if(l.qty>R.issuedFor(issue,l.itemId,l.batch)-R.returnedFor(s.returns,issue.id,l.itemId,l.batch,r.id))throw HttpError.badRequest(`${R.itemName(s,l.itemId)}: return exceeds the returnable balance.`);
  const good=r.lines.reduce((n,l)=>n+R.goodQty(l),0),all=r.lines.reduce((n,l)=>n+l.qty,0);
  if(decision==='Accept'&&good<all)throw HttpError.badRequest('Damaged or expired quantities cannot be accepted as usable. Choose Partially Accept.');
  if(decision==='Partially Accept'&&(good===0||good===all))throw HttpError.badRequest(good===0?'No good-condition quantity to accept. Choose Reject.':'All quantities are in good condition. Choose Accept.');
  const at=nowWall(),status=decision==='Accept'?'Accepted':decision==='Partially Accept'?'Partially Accepted':'Rejected';
  if(decision!=='Reject'){
   const items=await itemMap(tx,r.lines.map(l=>l.itemId));
   for(const [n,l] of r.lines.entries()){
    const qty=R.goodQty(l),item=items.get(l.itemId)!;if(qty<=0)continue;
    await changeStock(tx,item,l.batch,qty);
    await addMovement(tx,s,{refKey:`MV-${r.id}-${n}`,itemDbId:item.id,at,type:'Issue Return',reference:r.id,qtyIn:qty,qtyOut:0,by:actor.name,source:`${r.department} · Return against ${r.issueId}`,remarks:qty<l.qty?`${l.qty-qty} ${R.qtyUnit(s,l.itemId)} segregated as non-usable.`:'Inspected and confirmed usable.',batch:l.batch||undefined,expiry:s.batches.find(b=>b.itemId===l.itemId&&b.id===l.batch)?.expiry,location:'Central Store',sourceRef:r.issueId});
   }
  }
  await tx.csIssueReturn.update({where:{returnNo:no},data:{status,decision,verificationNotes:notes.trim(),verifiedBy:actor.name,verifiedAt:toWallClock(at),appliedToStock:decision!=='Reject',updatedById:actor.id}});
  const goodText=R.qtyText(s,r.lines.map(l=>({itemId:l.itemId,qty:R.goodQty(l)})));
  await log(tx,'return',no,actor,[{activity:decision==='Reject'?'Return rejected':`Return ${status.toLowerCase()}`,details:decision==='Reject'?'No stock movement; goods remain segregated':`${goodText} added to usable stock${good<all?'; non-usable quantity segregated':''}`,at}]);
  return {id:no};
 })
};

// ─── Stock adjustments ──────────────────────────────────────────────────────
type AdjData=z.infer<typeof adjustmentInput>;
async function adjustmentRow(tx:Tx,no:string){const row=await tx.csAdjustment.findUnique({where:{adjustmentNo:no},include:{item:true}});if(!row)throw HttpError.notFound('Stock adjustment');return row}
// Separation of duties: the requester cannot approve, reject or post their own adjustment.
function selfCheck(row:{requestedById:string|null;requestedBy:string},actor:Actor){if(row.requestedById?row.requestedById===actor.id:row.requestedBy===actor.name)throw new HttpError(403,'Self-approval is blocked: another authorized user must review an adjustment you requested.')}
function adjustmentErrors(physical:number,system:number,remarks:string){const e:string[]=[];if(physical===system)e.push('Physical count matches system stock; no adjustment is required.');if(!remarks.trim())e.push('Enter detailed remarks for the reviewer.');return e}
export const adjustments={
 save:(actor:Actor,no:string|undefined,d:AdjData,submit:boolean)=>run(async(tx,s)=>{
  const existing=no?s.adjustments.find(a=>a.id===no):undefined;
  if(no&&!existing)throw HttpError.notFound('Stock adjustment');
  if(existing&&existing.status!=='Draft')conflict('Only draft adjustments can be edited.');
  const item=(await itemMap(tx,[d.itemId])).get(d.itemId)!;
  const batch=item.batchTracked?d.batch:'';
  const e:string[]=[];
  if(item.batchTracked&&!s.batches.some(b=>b.itemId===d.itemId&&b.id===batch))e.push('Select the batch that was counted.');
  if(d.date>s.today)e.push('Adjustment date cannot be in the future.');
  // The system stock snapshot is always read from the ledger, never taken from the client.
  const system=R.currentStock(s,d.itemId,batch);
  if(submit)e.push(...adjustmentErrors(d.physical,system,d.remarks));
  invalid(e);
  const id=existing?.id??await nextNo(tx,'ADJ',s.adjustments.map(a=>a.id));
  const header={adjustmentDate:toDbDate(d.date),location:d.location,itemId:item.id,batchNo:batch,systemStock:system,physicalCount:d.physical,reason:d.reason,remarks:d.remarks,evidence:d.evidence??null,status:submit?'Pending Approval':'Draft',posted:false,reviewRemarks:'',rejectionReason:''};
  if(existing)await tx.csAdjustment.update({where:{adjustmentNo:id},data:header});
  else await tx.csAdjustment.create({data:{...header,adjustmentNo:id,requestedBy:actor.name,requestedById:actor.id}});
  await log(tx,'adjustment',id,actor,[{activity:existing?'Draft updated':'Created and counted',details:`None; system snapshot ${system}, physical count ${d.physical}`},...(submit?[{activity:'Submitted for approval',details:'None; pending independent review'}]:[])]);
  return {id};
 }),
 submit:(actor:Actor,no:string)=>run(async tx=>{
  const row=await adjustmentRow(tx,no);if(row.status!=='Draft')conflict('Only draft adjustments can be submitted.');
  invalid(adjustmentErrors(row.physicalCount,row.systemStock,row.remarks));
  await tx.csAdjustment.update({where:{id:row.id},data:{status:'Pending Approval'}});
  await log(tx,'adjustment',no,actor,[{activity:'Submitted for approval',details:'None; pending independent review'}]);
  return {id:no};
 }),
 cancel:(actor:Actor,no:string)=>run(async tx=>{
  const row=await adjustmentRow(tx,no);if(row.status!=='Draft')conflict('Only draft adjustments can be cancelled.');
  await tx.csAdjustment.update({where:{id:row.id},data:{status:'Cancelled'}});
  await log(tx,'adjustment',no,actor,[{activity:'Cancelled',details:'No ledger change'}]);
  return {id:no};
 }),
 approve:(actor:Actor,no:string,reviewRemarks:string)=>run(async tx=>{
  const row=await adjustmentRow(tx,no);if(row.status!=='Pending Approval')conflict('Only adjustments pending approval can be approved.');selfCheck(row,actor);
  const at=nowWall();
  await tx.csAdjustment.update({where:{id:row.id},data:{status:'Approved',approvedBy:actor.name,approvedAt:toWallClock(at),reviewRemarks}});
  await log(tx,'adjustment',no,actor,[{activity:'Approved',details:'None; awaiting authorized posting',at}]);
  return {id:no};
 }),
 reject:(actor:Actor,no:string,reason:string,reviewRemarks:string)=>run(async tx=>{
  const row=await adjustmentRow(tx,no);if(row.status!=='Pending Approval')conflict('Only adjustments pending approval can be rejected.');selfCheck(row,actor);
  const at=nowWall();
  await tx.csAdjustment.update({where:{id:row.id},data:{status:'Rejected',approvedBy:actor.name,approvedAt:toWallClock(at),rejectionReason:reason,reviewRemarks}});
  await log(tx,'adjustment',no,actor,[{activity:'Rejected',details:`No ledger change; ${reason}`,at}]);
  return {id:no};
 }),
 post:(actor:Actor,no:string)=>run(async(tx,s)=>{
  const row=await adjustmentRow(tx,no);if(row.status!=='Approved'||row.posted)conflict('Only approved adjustments that are not yet posted can be posted.');selfCheck(row,actor);
  // Never overwrite intervening movements: the ledger must still match the counted snapshot.
  const now=R.currentStock(s,row.item.code,row.batchNo),unit=row.item.unit.toLowerCase();
  if(now!==row.systemStock)conflict(`Stock changed since the count (now ${now} ${unit}). Recount and submit a new adjustment.`);
  const diff=row.physicalCount-row.systemStock,at=nowWall();
  await changeStock(tx,row.item,row.batchNo,diff);
  await addMovement(tx,s,{refKey:`MV-${no}`,itemDbId:row.itemId,at,type:'Stock Adjustment',reference:no,qtyIn:Math.max(0,diff),qtyOut:Math.max(0,-diff),by:actor.name,source:`${row.reason} · approved by ${row.approvedBy??'—'}`,remarks:row.remarks,batch:row.batchNo||undefined,expiry:s.batches.find(b=>b.itemId===row.item.code&&b.id===row.batchNo)?.expiry,location:row.location,sourceRef:no});
  await tx.csAdjustment.update({where:{id:row.id},data:{posted:true,postedBy:actor.name,postedAt:toWallClock(at),appliedToStock:true}});
  await log(tx,'adjustment',no,actor,[{activity:'Posted',details:`${diff<0?'Decrease':'Increase'} ${Math.abs(diff)} ${unit} posted once (${signed(diff)})`,at}]);
  return {id:no};
 })
};

export const snapshot=()=>loadSnapshot(prisma);

