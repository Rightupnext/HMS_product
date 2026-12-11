// Illustrative stock adjustments. Only an approved, posted adjustment changes the ledger.
import {nextMovementNo,saleable,storeBatches,storeItems,storeMovements} from '../storeData';
import type {Activity} from '../purchase/purchaseData';

export type AdjStatus='Draft'|'Pending Approval'|'Approved'|'Rejected'|'Cancelled';
export type AdjReason='Physical Count Discrepancy'|'Damaged Stock'|'Expired Stock'|'Lost Stock'|'Data Correction'|'Other';
export type Adjustment={id:string;date:string;location:string;itemId:string;batch:string;systemStock:number;physical:number;reason:AdjReason;remarks:string;evidence?:string;requestedBy:string;status:AdjStatus;posted:boolean;approvedBy?:string;approvedAt?:string;postedBy?:string;postedAt?:string;reviewRemarks:string;rejectionReason:string;activity:Activity[];appliedToStock?:boolean};

export const adjStatuses:AdjStatus[]=['Draft','Pending Approval','Approved','Rejected','Cancelled'];
export const adjReasons:AdjReason[]=['Physical Count Discrepancy','Damaged Stock','Expired Stock','Lost Stock','Data Correction','Other'];
export const adjColor:Record<AdjStatus,string>={Draft:'default','Pending Approval':'purple',Approved:'green',Rejected:'red',Cancelled:'default'};
// Separation of duties: the requester cannot approve or post their own adjustment.
export const blockSelfApproval=true;

const act=(at:string,activity:string,staff:string,details:string):Activity=>({at,activity,staff,details});
const base={location:'Central Store',itemId:'ST-004',batch:'',reviewRemarks:'',rejectionReason:'',posted:false};
export const seedAdjustments:Adjustment[]=[
 {...base,id:'ADJ-2026-0031',date:'2026-10-28',systemStock:80,physical:78,reason:'Physical Count Discrepancy',remarks:'2 reams short during the physical count.',evidence:'Count sheet attached (illustrative)',requestedBy:'R. Meena',status:'Pending Approval',activity:[act('2026-10-28T12:00','Created and counted','R. Meena','None; system snapshot 80, physical count 78'),act('2026-10-28T12:15','Submitted for approval','R. Meena','None; pending independent review')]},
 {...base,id:'ADJ-2026-0030',date:'2026-10-27',systemStock:80,physical:79,reason:'Data Correction',remarks:'Possible duplicate issue entry; verify before submission.',requestedBy:'Store Manager',status:'Draft',activity:[act('2026-10-27T16:00','Created and counted','Store Manager','None; system snapshot 80, physical count 79')]},
 {...base,id:'ADJ-2026-0029',date:'2026-10-26',systemStock:80,physical:77,reason:'Other',remarks:'Shortage noted without supporting count sheet.',requestedBy:'R. Meena',status:'Rejected',approvedBy:'Store Manager',approvedAt:'2026-10-26T17:00',rejectionReason:'No count sheet; recount required.',activity:[act('2026-10-26T15:00','Created and counted','R. Meena','None; system snapshot 80, physical count 77'),act('2026-10-26T15:10','Submitted for approval','R. Meena','None; pending independent review'),act('2026-10-26T17:00','Rejected','Store Manager','No ledger change; recount required')]},
 {...base,id:'ADJ-2026-0026',date:'2026-10-22',systemStock:82,physical:80,reason:'Physical Count Discrepancy',remarks:'2 reams damaged by water leak and written off.',evidence:'Count sheet attached (illustrative)',requestedBy:'R. Meena',status:'Approved',posted:true,approvedBy:'Store Manager',approvedAt:'2026-10-22T15:00',postedBy:'Store Manager',postedAt:'2026-10-22T15:30',reviewRemarks:'Count sheet verified.',activity:[act('2026-10-22T11:00','Created and counted','R. Meena','None; system snapshot 82, physical count 80'),act('2026-10-22T11:10','Submitted for approval','R. Meena','None; pending independent review'),act('2026-10-22T15:00','Approved','Store Manager','None; awaiting authorized posting'),act('2026-10-22T15:30','Posted','Store Manager','Decrease 2 reams posted once')]}
];

export const itemOf=(id:string)=>storeItems.find(i=>i.id===id);
export const unitOf=(id:string)=>itemOf(id)?.unit.toLowerCase()??'';
export const difference=(a:Pick<Adjustment,'physical'|'systemStock'>)=>a.physical-a.systemStock;
export const adjType=(a:Pick<Adjustment,'physical'|'systemStock'>)=>difference(a)>0?'Increase':difference(a)<0?'Decrease':'No change';
export const signed=(n:number)=>n>0?`+${n}`:n<0?`−${Math.abs(n)}`:'0';
// System stock is the batch's available quantity, or the item stock when it is not batch-tracked.
export function currentStock(itemId:string,batch:string){const item=itemOf(itemId);if(!item)return 0;if(item.batchTracked)return storeBatches.find(b=>b.itemId===itemId&&b.id===batch)?.available??0;return saleable(item)}
export const statusLabel=(a:Adjustment)=>a.status==='Approved'?(a.posted?'Approved · Posted':'Approved · Not posted'):a.status;

export function applyAdjustmentToStock(a:Adjustment){
 const item=itemOf(a.itemId),diff=difference(a),mvId=`MV-${a.id}`;
 if(!item||!diff||storeMovements.some(m=>m.id===mvId))return;
 if(item.batchTracked){const b=storeBatches.find(x=>x.itemId===a.itemId&&x.id===a.batch);if(b)b.available=Math.max(0,b.available+diff)}
 else item.stockWithoutBatch=Math.max(0,(item.stockWithoutBatch??0)+diff);
 storeMovements.push({id:mvId,no:nextMovementNo(),batch:a.batch||undefined,expiry:storeBatches.find(b=>b.itemId===a.itemId&&b.id===a.batch)?.expiry,location:a.location,sourceRef:a.id,itemId:a.itemId,at:a.postedAt??`${a.date}T12:00`,type:'Stock Adjustment',reference:a.id,qtyIn:Math.max(0,diff),qtyOut:Math.max(0,-diff),balance:saleable(item),by:a.postedBy??'Store Manager',source:`${a.reason} · approved by ${a.approvedBy??'—'}`,remarks:a.remarks});
}
