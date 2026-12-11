// Goods receipt notes: against an approved PO or as an authorized Direct GRN. Illustrative records.
import {fmtDate,fmtTime,nextMovementNo,saleable,storeBatches,storeItems,storeMovements,storeToday} from '../storeData';
import {textPdf} from '../pdf';
import {qtyText,type Activity,type PoStatus,type PurchaseOrder} from './purchaseData';

export type GrnType='Against PO'|'Direct GRN';
export type GrnStatus='Draft'|'Submitted'|'Under Verification'|'Pending Approval'|'Posted'|'Rejected'|'Cancelled';
export type DirectReason='Approved Emergency Purchase'|'Approved Non-PO Purchase'|'Other Authorized Exception';
export type QtyCheck='Review required'|'Checked';
export type PolicyCheck='Confirm configured requirements'|'Confirmed';
// One allocation per batch/lot. Delivered includes free units; inspection splits it into accept / reject / hold.
export type GrnAllocation={itemId:string;batch:string;delivered:number;free:number;mfg:string;expiry:string;storage:string;remarks:string;rate?:number;accepted?:number;rejected?:number;quarantined?:number;notes:string};
export type Grn={id:string;type:GrnType;at:string;poId?:string;vendor:string;store:string;location:string;challan:string;challanDate:string;invoiceNo:string;invoiceDate:string;receivedBy:string;createdAt:string;document?:string;remarks:string;directReason?:DirectReason;authRef?:string;authDocs?:string;status:GrnStatus;lines:GrnAllocation[];verificationRemarks:string;qtyCheck:QtyCheck;policyCheck:PolicyCheck;verifiedBy?:string;verifiedAt?:string;postedBy?:string;postedAt?:string;appliedToStock?:boolean;activity:Activity[]};

export const grnTypes:GrnType[]=['Against PO','Direct GRN'];
export const grnStatuses:GrnStatus[]=['Draft','Submitted','Under Verification','Pending Approval','Posted','Rejected','Cancelled'];
export const directReasons:DirectReason[]=['Approved Emergency Purchase','Approved Non-PO Purchase','Other Authorized Exception'];
export const grnColor:Record<GrnStatus,string>={Draft:'default',Submitted:'blue','Under Verification':'purple','Pending Approval':'gold',Posted:'green',Rejected:'red',Cancelled:'default'};
export const vendorCodes:Record<string,string>={'MedSupply Distributors':'VEN-001','HealthCare Suppliers':'VEN-002'};
export const receivingLocations=['LOC-001 · Central Store'];
export const locationCode=(l:string)=>l.split(' · ')[0];
export const hospital={name:'CDFC Hospital',address:'Hospital address: not configured'};

const SM='Store Manager';
const act=(at:string,activity:string,staff:string,details:string):Activity=>({at,activity,staff,details});
const alloc=(a:Partial<GrnAllocation>&{itemId:string;delivered:number}):GrnAllocation=>({batch:'',free:0,mfg:'',expiry:'',storage:'LOC-001',remarks:'',notes:'',...a});
const base={store:'Central Store',location:receivingLocations[0],invoiceNo:'',invoiceDate:'',receivedBy:SM,remarks:'',verificationRemarks:'',qtyCheck:'Review required' as QtyCheck,policyCheck:'Confirm configured requirements' as PolicyCheck};

export const seedGrns:Grn[]=[
 {...base,id:'GRN-2026-0055',type:'Direct GRN',at:'2026-10-28T16:20',vendor:'HealthCare Suppliers',challan:'DC-HC-0055',challanDate:'2026-10-28',createdAt:'2026-10-28T16:20',directReason:'Approved Emergency Purchase',authRef:'EXC-2026-0007 · recorded approval (demo)',authDocs:'emergency-authorisation.pdf',remarks:'Emergency stationery for records room.',status:'Submitted',lines:[alloc({itemId:'ST-004',delivered:5,remarks:'Outer wrap intact'})],activity:[act('2026-10-28T16:20','Delivery recorded',SM,'None · submitted for verification')]},
 {...base,id:'GRN-2026-0054',type:'Against PO',at:'2026-10-28T09:00',poId:'PO-2026-0087',vendor:'MedSupply Distributors',challan:'DC-MS-0054',challanDate:'2026-10-28',createdAt:'2026-10-28T09:00',remarks:'Partial delivery; inspect all quantities and batches.',status:'Under Verification',lines:[
  alloc({itemId:'ST-001',batch:'SY-027',delivered:30,expiry:'2028-03-31',remarks:'Inspect packaging',accepted:28,rejected:1,quarantined:1,notes:'Damaged pack rejected; 1 pack held for packaging review.'}),
  alloc({itemId:'ST-001',batch:'SY-028',delivered:20,expiry:'2028-04-30',remarks:'Inspect packaging',accepted:17,rejected:2,quarantined:1,notes:'Torn packs rejected; 1 pack held pending inspection.'}),
  alloc({itemId:'ST-003',batch:'SG-025',delivered:10,expiry:'2027-11-30',accepted:10,rejected:0,quarantined:0,notes:'Packaging intact.'})],
  activity:[act('2026-10-28T09:00','Delivery recorded',SM,'None · submitted for verification'),act('2026-10-28T10:30','Inspection saved',SM,'None · under verification')]},
 {...base,id:'GRN-2026-0052',type:'Against PO',at:'2026-10-28T11:30',poId:'PO-2026-0088',vendor:'HealthCare Suppliers',challan:'DC-HC-0052',challanDate:'2026-10-28',createdAt:'2026-10-28T11:30',remarks:'Second saline delivery; count pending.',status:'Draft',lines:[alloc({itemId:'ST-002',delivered:20})],activity:[act('2026-10-28T11:30','Draft saved',SM,'None · draft receipt')]},
 {...base,id:'GRN-2026-0051',type:'Against PO',at:'2026-10-28T10:15',poId:'PO-2026-0088',vendor:'HealthCare Suppliers',challan:'DC-HC-0051',challanDate:'2026-10-28',createdAt:'2026-10-28T10:15',remarks:'Saline delivery received at dock.',status:'Submitted',lines:[alloc({itemId:'ST-002',batch:'NS-121',delivered:20,expiry:'2028-06-30'})],activity:[act('2026-10-28T10:15','Delivery recorded',SM,'None · submitted for verification')]},
 {...base,id:'GRN-2026-0049',type:'Against PO',at:'2026-10-27T10:30',poId:'PO-2026-0087',vendor:'MedSupply Distributors',challan:'DC-MS-0049',challanDate:'2026-10-27',createdAt:'2026-10-27T10:30',remarks:'First partial delivery.',status:'Posted',verificationRemarks:'Quantities, batches and expiry verified.',qtyCheck:'Checked',policyCheck:'Confirmed',verifiedBy:'R. Meena',verifiedAt:'2026-10-27T10:50',postedBy:SM,postedAt:'2026-10-27T11:00',lines:[
  alloc({itemId:'ST-001',batch:'SY-025',delivered:30,expiry:'2028-01-31',accepted:30,rejected:0,quarantined:0,notes:'Packaging intact.'}),
  alloc({itemId:'ST-003',batch:'SG-023',delivered:5,expiry:'2027-06-30',accepted:5,rejected:0,quarantined:0,notes:'Packaging intact.'})],
  activity:[act('2026-10-27T10:30','Delivery recorded',SM,'None · submitted for verification'),act('2026-10-27T10:50','Verified','R. Meena','None · pending approval'),act('2026-10-27T11:00','Posted',SM,'30 packs + 5 boxes added')]}
];

// Item and quantity helpers
export const itemOf=(id:string)=>storeItems.find(i=>i.id===id);
export const unitOf=(id:string)=>itemOf(id)?.unit.toLowerCase()??'';
const singular:Record<string,string>={Packs:'Pack',Boxes:'Box',Bottles:'Bottle',Reams:'Ream'};
export const purchaseUnit=(id:string)=>{const u=itemOf(id)?.unit??'';return singular[u]??u};
export const fmtStampFull=(at:string)=>`${fmtDate(at)}, ${fmtTime(at)}`;
export const isPosted=(g:Grn)=>g.status==='Posted';
export const sumBy=(lines:GrnAllocation[],key:'delivered'|'free'|'accepted'|'rejected'|'quarantined')=>qtyText(Object.values(lines.reduce<Record<string,{itemId:string;qty:number}>>((m,l)=>{m[l.itemId]={itemId:l.itemId,qty:(m[l.itemId]?.qty??0)+(l[key]??0)};return m},{})));
export const itemTotal=(lines:GrnAllocation[],itemId:string,key:'delivered'|'free'|'accepted'|'rejected'|'quarantined')=>lines.filter(l=>l.itemId===itemId).reduce((n,l)=>n+(l[key]??0),0);
export const inspected=(l:GrnAllocation)=>l.accepted!=null&&l.rejected!=null&&l.quarantined!=null;
export const outcome=(l:GrnAllocation)=>[(l.accepted??0)>0&&'Accept',(l.quarantined??0)>0&&'Hold',(l.rejected??0)>0&&'Reject'].filter(Boolean).join(' + ')||'Pending inspection';
// Free units are counted once in stock but do not reduce the ordered PO balance.
export const paidAccepted=(l:GrnAllocation)=>Math.max(0,(l.accepted??0)-l.free);

export const acceptedFor=(grns:Grn[],poId:string,itemId:string,excludeId?:string)=>grns.filter(g=>g.poId===poId&&g.id!==excludeId&&isPosted(g)).reduce((n,g)=>n+g.lines.filter(l=>l.itemId===itemId).reduce((s,l)=>s+paidAccepted(l),0),0);
export const outstandingFor=(po:PurchaseOrder,grns:Grn[],itemId:string,excludeId?:string)=>Math.max(0,(po.items.find(i=>i.itemId===itemId)?.ordered??0)-acceptedFor(grns,po.id,itemId,excludeId));
export function poReceipt(po:PurchaseOrder,grns:Grn[]){const got=po.items.map(l=>acceptedFor(grns,po.id,l.itemId));return got.every((n,i)=>n>=po.items[i].ordered)?'Fully Received':got.some(n=>n>0)?'Partially Received':'Not received'}
export function poDisplayStatus(po:PurchaseOrder,grns:Grn[]):PoStatus{if(po.status!=='Sent to Vendor')return po.status;const r=poReceipt(po,grns);return r==='Not received'?po.status:r}
export const receivablePo=(po:PurchaseOrder,grns:Grn[])=>po.status==='Sent to Vendor'&&poReceipt(po,grns)!=='Fully Received';

// Receipt-entry checks (Save & Continue Verification). Drafts only need the source document.
export function receiptErrors(g:Pick<Grn,'type'|'at'|'poId'|'vendor'|'store'|'location'|'directReason'|'lines'>,po:PurchaseOrder|undefined,grns:Grn[],selfId?:string){
 const e:string[]=[];
 if(g.type==='Against PO'&&!po)e.push('Select an eligible approved purchase order.');
 if(g.type==='Direct GRN'){if(!g.vendor)e.push('Select the vendor.');if(!g.directReason)e.push('Select the reason for Direct GRN.')}
 if(!g.at)e.push('Enter the GRN date and time.');
 if(!g.store||!g.location)e.push('Select the receiving store and location.');
 const used=g.lines.filter(l=>l.itemId&&l.delivered>0);
 if(!used.length)e.push('Enter the delivered quantity for at least one item.');
 const seen=new Set<string>();
 used.forEach(l=>{
  const item=itemOf(l.itemId),name=item?.name??l.itemId;
  if(l.free<0||l.free>l.delivered)e.push(`${name}: free quantity must be within the delivered quantity.`);
  if(item?.batchTracked){
   if(!l.batch.trim())e.push(`${name}: enter the batch / lot number.`);
   if(!l.expiry)e.push(`${name}${l.batch?' '+l.batch:''}: enter the expiry date.`);else if(l.expiry<=g.at.slice(0,10))e.push(`${name} ${l.batch}: expiry must be after the receipt date.`);
   if(l.mfg&&l.expiry&&l.mfg>=l.expiry)e.push(`${name} ${l.batch}: manufacturing date must be before expiry.`);
   const key=l.itemId+'|'+l.batch.trim();if(l.batch&&seen.has(key))e.push(`${name}: batch ${l.batch} is allocated twice.`);seen.add(key);
   if(l.batch&&storeBatches.some(b=>b.itemId===l.itemId&&b.id===l.batch.trim()))e.push(`${name}: batch ${l.batch} already exists in stock.`);
  }else if(!item?.batchTracked&&used.filter(x=>x.itemId===l.itemId).length>1)e.push(`${name}: untracked items use a single item row.`);
 });
 if(po)[...new Set(used.map(l=>l.itemId))].forEach(id=>{const paid=used.filter(l=>l.itemId===id).reduce((n,l)=>n+l.delivered-l.free,0);if(paid>outstandingFor(po,grns,id,selfId))e.push(`${itemOf(id)?.name}: delivery exceeds the outstanding PO quantity. Extra goods require an authorized exception or a separate approved receipt.`)});
 return [...new Set(e)];
}
// Verification and posting gate: everything that must be true before stock can post.
export function postingBlockers(g:Grn,po:PurchaseOrder|undefined,grns:Grn[]){
 const b:string[]=[];
 if(g.type==='Against PO'&&(!po||!receivablePo(po,grns)))b.push('The linked purchase order is not open for receipt.');
 if(g.type==='Direct GRN'&&!g.directReason)b.push('Direct GRN authorization reason is missing.');
 g.lines.forEach(l=>{
  const label=`${l.itemId}${l.batch?' / '+l.batch:''}`;
  if(!inspected(l))b.push(`${label}: enter accept, reject and hold quantities.`);
  else if((l.accepted??0)+(l.rejected??0)+(l.quarantined??0)!==l.delivered)b.push(`${label}: accepted + rejected + quarantined must equal the physical delivered quantity (${l.delivered}).`);
  if(((l.rejected??0)>0||(l.quarantined??0)>0)&&!l.notes.trim())b.push(`${label}: record the reason for rejection or hold.`);
  if(itemOf(l.itemId)?.batchTracked&&(l.accepted??0)>0&&l.expiry&&l.expiry<storeToday)b.push(`${label}: expired goods cannot be accepted as usable stock.`);
 });
 if(po)[...new Set(g.lines.map(l=>l.itemId))].forEach(id=>{const paid=g.lines.filter(l=>l.itemId===id).reduce((n,l)=>n+paidAccepted(l),0);if(paid>outstandingFor(po,grns,id,g.id))b.push(`${itemOf(id)?.name}: accepted quantity exceeds the outstanding PO quantity.`)});
 if(!g.verificationRemarks.trim())b.push('Enter verification remarks.');
 if(g.qtyCheck!=='Checked')b.push('Quantity / batch / expiry check is not confirmed.');
 if(g.policyCheck!=='Confirmed')b.push('Policy / authorization check is not confirmed.');
 return [...new Set(b)];
}

// Posting adds only accepted quantities to usable stock, once per GRN.
export function applyGrnToStock(g:Grn){
 g.lines.forEach((l,n)=>{
  const item=itemOf(l.itemId),qty=l.accepted??0,mvId=`MV-${g.id}-${n}`;
  if(!item||qty<=0||storeMovements.some(m=>m.id===mvId))return;
  if(item.batchTracked)storeBatches.push({id:l.batch,itemId:item.id,received:l.delivered,accepted:qty,available:qty,expiry:l.expiry,manufactured:l.mfg||undefined,supplier:`${g.vendor} · Demo`,grn:g.id,grnPosted:(g.postedAt??g.at).slice(0,10),location:g.store});
  else item.stockWithoutBatch=(item.stockWithoutBatch??0)+qty;
  storeMovements.push({id:mvId,no:nextMovementNo(),batch:item.batchTracked?l.batch:undefined,expiry:item.batchTracked?l.expiry:undefined,location:g.store,sourceRef:g.poId??g.authRef,itemId:item.id,at:g.postedAt??g.at,type:'Stock Receipt (GRN)',reference:g.id,qtyIn:qty,qtyOut:0,balance:saleable(item),by:g.postedBy??'Store Manager',source:`${g.vendor} · Demo${item.batchTracked?' · Batch '+l.batch:''}`,remarks:(l.rejected||l.quarantined)?`${l.rejected??0} rejected and ${l.quarantined??0} quarantined excluded from usable stock.`:'Received and accepted.'});
 });
}

export function grnPdf(g:Grn,title:string){
 const lines=[hospital.name,hospital.address,'',`GOODS RECEIPT NOTE - ${g.id}`,`${fmtStampFull(g.at)} - Status: ${g.status.toUpperCase()}`,title,'',`Receipt type: ${g.type==='Against PO'?'GRN Against PO':'Direct GRN'}`,`Vendor: ${g.vendor} / ${vendorCodes[g.vendor]??'-'}`,`Purchase order: ${g.poId??'None - Direct GRN'}`,`Receiving store / location: ${g.store} / ${locationCode(g.location)}`,`Delivery challan: ${g.challan||'Not recorded'} / ${g.challanDate?fmtDate(g.challanDate):'-'}`,`Supplier invoice: ${g.invoiceNo||'Not provided'} / ${g.invoiceDate?fmtDate(g.invoiceDate):'Not provided'}`,'',
  'Item | Unit | Delivered | Accepted | Rejected | Quarantined | Batch | Expiry | Remarks',
  ...g.lines.map(l=>[l.itemId+' '+(itemOf(l.itemId)?.name??''),unitOf(l.itemId),l.delivered,l.accepted??'-',l.rejected??'-',l.quarantined??'-',l.batch||'-',l.expiry?fmtDate(l.expiry):'-',l.notes||l.remarks||'-'].join(' | ')),'',
  `Total delivered: ${sumBy(g.lines,'delivered')}`,`Total accepted: ${sumBy(g.lines,'accepted')}`,`Total rejected: ${sumBy(g.lines,'rejected')}`,`Total quarantined: ${sumBy(g.lines,'quarantined')}`,'',
  `Received by: ${g.receivedBy}`,`Verified by: ${g.verifiedBy??'In progress / not completed'}`,`Approved / posted by: ${g.postedBy??'Not posted'}`,`Posting date and time: ${g.postedAt?fmtStampFull(g.postedAt):'Not posted'}`,'','This GRN records goods receipt and inspection. It is not a supplier invoice or proof of supplier payment.'
 ];
 return textPdf(lines);
}
