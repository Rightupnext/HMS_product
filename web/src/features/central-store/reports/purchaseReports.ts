// Purchase and vendor-wise reports: order commitments compared with accepted quantities from posted GRNs.
import dayjs from 'dayjs';
import {fmtDate,storeItems,storeToday} from '../storeData';
import {money,poTotals,qtyText,type PoLine,type PurchaseOrder} from '../purchase/purchaseData';
import {acceptedFor,isPosted,poReceipt,type Grn} from '../purchase/grnData';

export type PurchaseFilters={from:string;to:string;supplier:string;poNo:string;category:string;status:string};
export const defaultPurchaseFilters:PurchaseFilters={from:'2026-10-01',get to(){return storeToday},supplier:'All suppliers',poNo:'',category:'All categories',status:'All statuses'};
export const approvalLabel=(po:PurchaseOrder)=>po.status==='Approved'||po.status==='Sent to Vendor'?'Approved':po.status==='Pending Approval'?'Pending approval':po.status;
export const deliveryStatus=(po:PurchaseOrder,grns:Grn[])=>po.status==='Sent to Vendor'?poReceipt(po,grns):po.status==='Cancelled'?'Cancelled':'Not sent';
export const purchaseStatuses=['Draft','Pending approval','Approved','Cancelled'];
export const deliveryStatuses=['Not sent','Not received','Partially Received','Fully Received'];
const unitPriceWithTax=(l:PoLine)=>l.unitPrice*(1+l.taxPct/100);
/** Accepted quantity from posted GRNs, valued at the PO line price and recorded tax (free units excluded). */
export function lineReceived(po:PurchaseOrder,l:PoLine,grns:Grn[]){const qty=acceptedFor(grns,po.id,l.itemId);return {qty,value:qty*unitPriceWithTax(l),pending:Math.max(0,l.ordered-qty)}}
export function poFigures(po:PurchaseOrder,grns:Grn[]){
 const ordered=poTotals(po.items).grand,received=po.items.reduce((n,l)=>n+lineReceived(po,l,grns).value,0);
 return {ordered,received,pending:Math.max(0,ordered-received),
  orderedQty:qtyText(po.items.map(l=>({itemId:l.itemId,qty:l.ordered}))),
  receivedQty:qtyText(po.items.map(l=>({itemId:l.itemId,qty:lineReceived(po,l,grns).qty}))),
  pendingQty:qtyText(po.items.map(l=>({itemId:l.itemId,qty:lineReceived(po,l,grns).pending})))};
}
export function purchaseRows(pos:PurchaseOrder[],f:PurchaseFilters){
 return pos.filter(p=>p.date>=f.from&&p.date<=f.to&&(f.supplier==='All suppliers'||p.vendor===f.supplier)&&(!f.poNo.trim()||p.id.toLowerCase().includes(f.poNo.trim().toLowerCase()))&&(f.category==='All categories'||p.items.some(l=>storeItems.find(i=>i.id===l.itemId)?.category===f.category))&&(f.status==='All statuses'||approvalLabel(p)===f.status));
}
export const purchaseFilterText=(f:PurchaseFilters,withPo=true)=>`Date Range: ${dayjs(f.from).format('DD')}–${fmtDate(f.to)} · Supplier: ${f.supplier}${withPo?` · Purchase Order Number: ${f.poNo||'All POs'}`:''} · Item Category: ${f.category} · Purchase Order Status: ${f.status}`;
export const taxBasis=(pos:PurchaseOrder[])=>{const rates=[...new Set(pos.flatMap(p=>p.items.map(l=>l.taxPct)))];return rates.length?`${pos.length===1?'This PO uses its':'These POs use their'} recorded ${rates.join('% / ')}% GST. Do not apply ${rates.length===1?'this rate':'these rates'} to other items.`:''};
export function purchaseNotes(pos:PurchaseOrder[],grns:Grn[]){
 const t=pos.reduce((a,p)=>{const f=poFigures(p,grns);return {o:a.o+f.ordered,r:a.r+f.received,p:a.p+f.pending}},{o:0,r:0,p:0});
 const linked=grns.filter(g=>pos.some(p=>p.id===g.poId));
 const posted=linked.filter(isPosted).map(g=>g.id),pending=linked.filter(g=>!isPosted(g)&&g.status!=='Cancelled'&&g.status!=='Rejected').map(g=>g.id);
 return [`Recorded PO value ${money(t.o)}; posted received value ${money(t.r)}; pending value ${money(t.p)}. ${taxBasis(pos)} Pending = ordered − accepted posted quantities.`,
  `Source: ${pos.map(p=>p.linkedPr?`${p.id} / ${p.linkedPr}`:p.id).join(', ')||'no purchase orders'}; ${posted.length?`posted ${posted.join(', ')} only`:'no posted GRNs'}.${pending.length?` Pending ${pending.join(', ')} excluded.`:''}`];
}
export type TrendRow={key:string;label:string;pos:PurchaseOrder[];ordered:number;received:number;pending:number};
export function purchaseTrend(pos:PurchaseOrder[],grns:Grn[]):TrendRow[]{
 const map=new Map<string,PurchaseOrder[]>();pos.forEach(p=>map.set(p.date,[...(map.get(p.date)??[]),p]));
 return [...map.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([key,list])=>{const sum=(k:'ordered'|'received'|'pending')=>list.reduce((n,p)=>n+poFigures(p,grns)[k],0);return {key,label:fmtDate(key),pos:list,ordered:sum('ordered'),received:sum('received'),pending:sum('pending')}});
}

export type VendorFilters={from:string;to:string;supplier:string;category:string;status:string};
export const defaultVendorFilters:VendorFilters={from:'2026-10-01',get to(){return storeToday},supplier:'All suppliers',category:'All categories',status:'All statuses'};
export type VendorRow={vendor:string;pos:PurchaseOrder[];ordered:number;received:number;pending:number;last:string};
export function vendorRows(pos:PurchaseOrder[],grns:Grn[],f:VendorFilters):VendorRow[]{
 const list=purchaseRows(pos,{...f,poNo:''}),map=new Map<string,PurchaseOrder[]>();
 list.forEach(p=>map.set(p.vendor,[...(map.get(p.vendor)??[]),p]));
 return [...map.entries()].map(([vendor,vpos])=>{const sum=(k:'ordered'|'received'|'pending')=>vpos.reduce((n,p)=>n+poFigures(p,grns)[k],0);return {vendor,pos:vpos,ordered:sum('ordered'),received:sum('received'),pending:sum('pending'),last:vpos.map(p=>p.date).sort().at(-1)!}});
}
export const vendorFilterText=(f:VendorFilters)=>purchaseFilterText({...f,poNo:''},false);
export function vendorItems(vpos:PurchaseOrder[],grns:Grn[]){
 const map=new Map<string,{itemId:string;ordered:number;accepted:number;pending:number;value:number}>();
 vpos.forEach(po=>po.items.forEach(l=>{const r=lineReceived(po,l,grns),row=map.get(l.itemId)??{itemId:l.itemId,ordered:0,accepted:0,pending:0,value:0};row.ordered+=l.ordered;row.accepted+=r.qty;row.pending+=r.pending;row.value+=r.value;map.set(l.itemId,row)}));
 return [...map.values()];
}
