// Pure central store rules, evaluated on a snapshot. They match the frontend checks
// (purchase/grnData.ts, transactions/txData.ts, useTransactionStore.ts, adjData.ts)
// so the server rejects exactly what the screens would block.
import type {Grn,GrnAllocation,Indent,IndentLine,IssueLine,IssueReturn,PurchaseOrder,Snapshot,StockIssue,StoreBatch,StoreItem} from './types.js';

const nearExpiryDays=30;
export const qtyUnit=(s:Snapshot,itemId:string)=>s.items.find(i=>i.id===itemId)?.unit.toLowerCase()??'';
export const itemName=(s:Snapshot,itemId:string)=>s.items.find(i=>i.id===itemId)?.name??itemId;
export function qtyText(s:Snapshot,parts:{itemId:string;qty:number}[]){
 const merged=Object.values(parts.reduce<Record<string,{itemId:string;qty:number}>>((m,p)=>{m[p.itemId]={itemId:p.itemId,qty:(m[p.itemId]?.qty??0)+p.qty};return m},{}));
 const shown=merged.filter(p=>p.qty>0);return shown.length?shown.map(p=>`${p.qty} ${qtyUnit(s,p.itemId)}`).join(' + '):'0';
}

// Inventory
export function batchStatus(b:StoreBatch,today:string){if(b.expiry<today)return 'Expired';if(b.available<=0)return 'Depleted';return (Date.parse(b.expiry)-Date.parse(today))/86400000<=nearExpiryDays?'Near Expiry':'Active'}
export function saleable(s:Snapshot,item:StoreItem){return item.batchTracked?s.batches.filter(b=>b.itemId===item.id&&!b.blocked&&batchStatus(b,s.today)!=='Expired').reduce((n,b)=>n+b.available,0):item.stockWithoutBatch??0}
export function currentStock(s:Snapshot,itemId:string,batch:string){const item=s.items.find(i=>i.id===itemId);if(!item)return 0;return item.batchTracked?s.batches.find(b=>b.itemId===itemId&&b.id===batch)?.available??0:saleable(s,item)}

// Goods receipts
export const isPosted=(g:Grn)=>g.status==='Posted';
export const inspected=(l:GrnAllocation)=>l.accepted!=null&&l.rejected!=null&&l.quarantined!=null;
export const paidAccepted=(l:GrnAllocation)=>Math.max(0,(l.accepted??0)-l.free);
export const acceptedFor=(grns:Grn[],poId:string,itemId:string,excludeId?:string)=>grns.filter(g=>g.poId===poId&&g.id!==excludeId&&isPosted(g)).reduce((n,g)=>n+g.lines.filter(l=>l.itemId===itemId).reduce((t,l)=>t+paidAccepted(l),0),0);
export const outstandingFor=(po:PurchaseOrder,grns:Grn[],itemId:string,excludeId?:string)=>Math.max(0,(po.items.find(i=>i.itemId===itemId)?.ordered??0)-acceptedFor(grns,po.id,itemId,excludeId));
export function poReceipt(po:PurchaseOrder,grns:Grn[]){const got=po.items.map(l=>acceptedFor(grns,po.id,l.itemId));return got.every((n,i)=>n>=po.items[i].ordered)?'Fully Received':got.some(n=>n>0)?'Partially Received':'Not received'}
export const receivablePo=(po:PurchaseOrder,grns:Grn[])=>po.status==='Sent to Vendor'&&poReceipt(po,grns)!=='Fully Received';

export function receiptErrors(s:Snapshot,g:Pick<Grn,'type'|'at'|'poId'|'vendor'|'store'|'location'|'directReason'|'lines'>,po:PurchaseOrder|undefined,selfId?:string){
 const e:string[]=[];
 if(g.type==='Against PO'&&!po)e.push('Select an eligible approved purchase order.');
 if(g.type==='Direct GRN'){if(!g.vendor)e.push('Select the vendor.');if(!g.directReason)e.push('Select the reason for Direct GRN.')}
 if(!g.at)e.push('Enter the GRN date and time.');else if(g.at.slice(0,10)>s.today)e.push('GRN date cannot be in the future.');
 if(!g.store||!g.location)e.push('Select the receiving store and location.');
 const used=g.lines.filter(l=>l.itemId&&l.delivered>0);
 if(!used.length)e.push('Enter the delivered quantity for at least one item.');
 const seen=new Set<string>();
 used.forEach(l=>{
  const item=s.items.find(i=>i.id===l.itemId),name=item?.name??l.itemId;
  if(!item){e.push(`${l.itemId} is not an active Item Master record.`);return}
  if(po&&!po.items.some(i=>i.itemId===l.itemId))e.push(`${name} is not on ${po.id}.`);
  if(l.free<0||l.free>l.delivered)e.push(`${name}: free quantity must be within the delivered quantity.`);
  if(item.batchTracked){
   if(!l.batch.trim())e.push(`${name}: enter the batch / lot number.`);
   if(!l.expiry)e.push(`${name}${l.batch?' '+l.batch:''}: enter the expiry date.`);else if(l.expiry<=g.at.slice(0,10))e.push(`${name} ${l.batch}: expiry must be after the receipt date.`);
   if(l.mfg&&l.expiry&&l.mfg>=l.expiry)e.push(`${name} ${l.batch}: manufacturing date must be before expiry.`);
   const key=l.itemId+'|'+l.batch.trim();if(l.batch&&seen.has(key))e.push(`${name}: batch ${l.batch} is allocated twice.`);seen.add(key);
   if(l.batch&&s.batches.some(b=>b.itemId===l.itemId&&b.id===l.batch.trim()))e.push(`${name}: batch ${l.batch} already exists in stock.`);
  }else if(used.filter(x=>x.itemId===l.itemId).length>1)e.push(`${name}: untracked items use a single item row.`);
 });
 if(po)[...new Set(used.map(l=>l.itemId))].forEach(id=>{const paid=used.filter(l=>l.itemId===id).reduce((n,l)=>n+l.delivered-l.free,0);if(paid>outstandingFor(po,s.grns,id,selfId))e.push(`${itemName(s,id)}: delivery exceeds the outstanding PO quantity. Extra goods require an authorized exception or a separate approved receipt.`)});
 return [...new Set(e)];
}
export function postingBlockers(s:Snapshot,g:Grn,po:PurchaseOrder|undefined){
 const b:string[]=[];
 if(g.type==='Against PO'&&(!po||!receivablePo(po,s.grns)))b.push('The linked purchase order is not open for receipt.');
 if(g.type==='Direct GRN'&&!g.directReason)b.push('Direct GRN authorization reason is missing.');
 g.lines.forEach(l=>{
  const label=`${l.itemId}${l.batch?' / '+l.batch:''}`;
  if(!inspected(l))b.push(`${label}: enter accept, reject and hold quantities.`);
  else if((l.accepted??0)+(l.rejected??0)+(l.quarantined??0)!==l.delivered)b.push(`${label}: accepted + rejected + quarantined must equal the physical delivered quantity (${l.delivered}).`);
  if(((l.rejected??0)>0||(l.quarantined??0)>0)&&!l.notes.trim())b.push(`${label}: record the reason for rejection or hold.`);
  if(s.items.find(i=>i.id===l.itemId)?.batchTracked&&(l.accepted??0)>0&&l.expiry&&l.expiry<s.today)b.push(`${label}: expired goods cannot be accepted as usable stock.`);
  if(s.items.find(i=>i.id===l.itemId)?.batchTracked&&(l.accepted??0)>0&&s.batches.some(x=>x.itemId===l.itemId&&x.id===l.batch))b.push(`${label}: batch already exists in stock.`);
 });
 if(po)[...new Set(g.lines.map(l=>l.itemId))].forEach(id=>{const paid=g.lines.filter(l=>l.itemId===id).reduce((n,l)=>n+paidAccepted(l),0);if(paid>outstandingFor(po,s.grns,id,g.id))b.push(`${itemName(s,id)}: accepted quantity exceeds the outstanding PO quantity.`)});
 if(!g.verificationRemarks.trim())b.push('Enter verification remarks.');
 if(g.qtyCheck!=='Checked')b.push('Quantity / batch / expiry check is not confirmed.');
 if(g.policyCheck!=='Confirmed')b.push('Policy / authorization check is not confirmed.');
 return [...new Set(b)];
}

// Stock issues
export const remainingOf=(l:IndentLine)=>Math.max(0,(l.approved??0)-(l.issued??0));
export const issuableIndent=(i:Indent)=>(i.status==='Approved'||i.status==='Partially Issued')&&i.items.some(l=>remainingOf(l)>0);
export function issueErrors(s:Snapshot,indent:Indent|undefined,lines:IssueLine[],date:string){
 const e:string[]=[];
 if(!indent)return ['Select an approved indent with quantities still due.'];
 if(!issuableIndent(indent))return [`${indent.id} has no approved quantity still due.`];
 if(!date)e.push('Enter the issue date.');else if(date>s.today)e.push('Issue date cannot be in the future.');else if(date<indent.date)e.push('Issue date cannot be before the indent date.');
 const used=lines.filter(l=>l.qty>0);
 if(!used.length)e.push('Enter an issue quantity for at least one item.');
 const perItem=new Map<string,number>(),perBatch=new Map<string,number>();
 used.forEach(l=>{perItem.set(l.itemId,(perItem.get(l.itemId)??0)+l.qty);if(l.batch)perBatch.set(l.itemId+'|'+l.batch,(perBatch.get(l.itemId+'|'+l.batch)??0)+l.qty)});
 perItem.forEach((qty,itemId)=>{const line=indent.items.find(i=>i.itemId===itemId),item=s.items.find(i=>i.id===itemId);if(!line||!item){e.push(`${itemId} is not on the linked indent.`);return}if(qty>remainingOf(line))e.push(`${item.name}: issue quantity exceeds the remaining approved quantity (${remainingOf(line)}).`);if(!item.batchTracked&&qty>(item.stockWithoutBatch??0))e.push(`${item.name}: only ${item.stockWithoutBatch??0} ${qtyUnit(s,itemId)} available.`)});
 used.forEach(l=>{if(s.items.find(i=>i.id===l.itemId)?.batchTracked&&!l.batch)e.push(`${itemName(s,l.itemId)}: select an eligible batch.`)});
 perBatch.forEach((qty,key)=>{const [itemId,batch]=key.split('|'),b=s.batches.find(x=>x.itemId===itemId&&x.id===batch);if(!b||b.blocked||batchStatus(b,s.today)==='Expired')e.push(`Batch ${batch} is not eligible for issue.`);else if(qty>b.available)e.push(`Batch ${batch}: only ${b.available} ${qtyUnit(s,itemId)} saleable stock available.`)});
 return [...new Set(e)];
}

// Issue returns
export const isConfirmedIssue=(i:StockIssue)=>i.status==='Issued'||i.status==='Partially Issued';
export const countsAsReturned=(r:IssueReturn)=>r.status==='Pending Verification'||r.status==='Accepted'||r.status==='Partially Accepted';
export const issuedFor=(issue:StockIssue,itemId:string,batch:string)=>issue.lines.filter(l=>l.itemId===itemId&&l.batch===batch).reduce((n,l)=>n+l.qty,0);
export const returnedFor=(returns:IssueReturn[],issueId:string,itemId:string,batch:string,excludeId?:string)=>returns.filter(r=>r.issueId===issueId&&r.id!==excludeId&&countsAsReturned(r)).reduce((n,r)=>n+r.lines.filter(l=>l.itemId===itemId&&l.batch===batch).reduce((t,l)=>t+l.qty,0),0);
export const goodQty=(l:{allocations:{condition:string;qty:number}[]})=>l.allocations.filter(a=>a.condition==='Good').reduce((n,a)=>n+a.qty,0);
