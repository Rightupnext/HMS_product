// Store report calculations. Reports are read-only views over the posted ledger and
// existing documents; nothing here changes stock or source records.
import dayjs from 'dayjs';
import {serverMode} from '../../../shared/api/dataSource';
import {batchStatus,fmtDate,ledgerType,saleable,storeBatches,storeItems,storeMovements,storeToday,type StockMovement,type StockStatus,type StoreItem} from '../storeData';
import {qtyText,type PurchaseOrder} from '../purchase/purchaseData';
import {inspected,isPosted,paidAccepted,sumBy,type Grn} from '../purchase/grnData';

export type ReportColumn={key:string;title:string};
export type ReportRow=Record<string,string|number>;
/** A generated report as shown on Report Output / Preview and exported to PDF / CSV. */
export type ReportDoc={key:string;title:string;meta:string;filters:string;columns:ReportColumn[];rows:ReportRow[];notes:string[]};

export const generatedStamp=()=>dayjs().format('DD MMM YYYY, HH:mm:ss.SSS');
export const unitOf=(itemId:string)=>storeItems.find(i=>i.id===itemId)?.unit.toLowerCase()??'';
const day=(at:string)=>at.slice(0,10);
const inPeriod=(date:string,from:string,to:string)=>(!from||date>=from)&&(!to||date<=to);
export const daysBetween=(from:string,to:string)=>Math.round((Date.parse(to)-Date.parse(from))/86400000);
const ageText=(from:string,to:string)=>{const n=Math.max(0,daysBetween(from,to));return `${n} ${n===1?'day':'days'}`};

// ─── Stock Statement ────────────────────────────────────────────────────────
export type StockFilters={store:string;category:string;itemId:string;status:'All'|StockStatus;asOf:string;opening:string};
export const defaultStockFilters:StockFilters={store:'Central Store',category:'All categories',itemId:'All items',status:'All',get asOf(){return storeToday},opening:'2026-10-01'};
export type StockRow={itemId:string;name:string;category:string;unit:string;opening:number;received:number;returned:number;issued:number;adjustments:number;closing:number;available:number;status:StockStatus;sources:StockMovement[]};

const itemMoves=(itemId:string,store:string)=>storeMovements.filter(m=>m.itemId===itemId&&(m.location??'Central Store')===store).sort((a,b)=>a.at.localeCompare(b.at)||a.no.localeCompare(b.no));
/** Balance before the opening date: last earlier posting, else the balance before the first posting, else current stock (no ledger history). */
function openingBalance(item:StoreItem,moves:StockMovement[],opening:string){
 const before=moves.filter(m=>day(m.at)<opening);
 if(before.length)return before[before.length-1].balance;
 if(moves.length)return moves[0].balance-moves[0].qtyIn+moves[0].qtyOut;
 return saleable(item);
}
export function stockStatement(f:StockFilters):StockRow[]{
 return storeItems.filter(i=>(f.category==='All categories'||i.category===f.category)&&(f.itemId==='All items'||i.id===f.itemId)&&i.location===f.store).map(item=>{
  const moves=itemMoves(item.id,f.store),period=moves.filter(m=>inPeriod(day(m.at),f.opening,f.asOf));
  const opening=openingBalance(item,moves,f.opening);
  const sum=(type:StockMovement['type'],key:'qtyIn'|'qtyOut')=>period.filter(m=>m.type===type).reduce((n,m)=>n+m[key],0);
  const received=sum('Stock Receipt (GRN)','qtyIn'),returned=sum('Issue Return','qtyIn'),issued=sum('Stock Issue','qtyOut');
  const adjustments=sum('Stock Adjustment','qtyIn')-sum('Stock Adjustment','qtyOut');
  const closing=opening+received+returned+adjustments-issued;
  // Available stock is only known for the current snapshot; earlier as-of dates report the closing balance.
  const available=f.asOf>=storeToday?saleable(item):closing;
  const status:StockStatus=available<=0?'Out of Stock':available<item.minimum?'Low Stock':'In Stock';
  return {itemId:item.id,name:item.name,category:item.category,unit:item.unit.toLowerCase(),opening,received,returned,issued,adjustments,closing,available,status,sources:period};
 }).filter(r=>f.status==='All'||r.status===f.status);
}
export const stockFormula=(r:StockRow)=>`${r.opening} + ${r.received} + ${r.returned} ${r.adjustments<0?'−':'+'} ${Math.abs(r.adjustments)} − ${r.issued} = ${r.closing} ${r.unit}`;
const signedQty=(m:StockMovement)=>m.qtyIn?`+${m.qtyIn}`:`−${m.qtyOut}`;
export const sourceText=(rows:StockRow[])=>rows.flatMap(r=>r.sources.map(m=>`${m.reference} ${signedQty(m)} ${r.unit}`)).join('; ')||'No posted movements in the selected period.';
export const stockFilterText=(f:StockFilters)=>`Store: ${f.store} · Item Category: ${f.category} · Item: ${f.itemId==='All items'?'All items':`${storeItems.find(i=>i.id===f.itemId)?.name} / ${f.itemId}`} · Stock Status: ${f.status==='All'?'All statuses':f.status} · As-of Date: ${fmtDate(f.asOf)} · Opening Balance Date: ${fmtDate(f.opening)}`;

// ─── Item / Batch details ───────────────────────────────────────────────────
export type BatchRow={batch:string;receipt:string;expiry:string;available:number|null;age:string;status:string;mapped:boolean};
export function itemBatchRows(itemId:string,f:StockFilters):BatchRow[]{
 const known=storeBatches.filter(b=>b.itemId===itemId&&b.location===f.store&&(!b.grnPosted||b.grnPosted<=f.asOf)).map(b=>({batch:b.id,receipt:b.grnPosted?`${fmtDate(b.grnPosted)} / ${b.grn}`:'Receipt date unavailable',expiry:b.expiry,available:serverMode&&f.asOf<storeToday?null:b.available,age:b.grnPosted?ageText(b.grnPosted,f.asOf):'Age unavailable',status:batchStatus(b),mapped:true}));
 // Batches seen in posted receipts but without a current batch record stay visible as unmapped.
 const ledgerOnly=itemMoves(itemId,f.store).filter(m=>m.type==='Stock Receipt (GRN)'&&m.batch&&!known.some(k=>k.batch===m.batch)&&day(m.at)<=f.asOf).map(m=>({batch:m.batch!,receipt:`${fmtDate(m.at)} / ${m.reference}`,expiry:m.expiry??'',available:null,age:ageText(day(m.at),f.asOf),status:m.expiry&&m.expiry<storeToday?'Expired':'Batch record unavailable',mapped:false}));
 return [...known,...ledgerOnly];
}
export const movementLabel=(m:StockMovement)=>({'GRN Receipt':'Posted Receipt','Stock Issue':'Confirmed Issue','Accepted Issue Return':'Accepted Return','Stock Adjustment In':'Adjustment In','Stock Adjustment Out':'Adjustment Out'})[ledgerType(m)];

// ─── GRN reports ────────────────────────────────────────────────────────────
export type GrnFilters={from:string;to:string;store:string;supplier:string;grnNo:string;poNo:string;itemId:string;status:string;approval:string};
export const defaultGrnFilters:GrnFilters={from:'2026-10-01',get to(){return storeToday},store:'Central Store',supplier:'All suppliers',grnNo:'',poNo:'',itemId:'All PO items',status:'All statuses',approval:'All approval statuses'};
export const approvalStatuses=['Approved / Posted','Pending approval','Not approved','Rejected','Cancelled'];
export const approvalStatus=(g:Grn)=>g.status==='Posted'?'Approved / Posted':g.status==='Pending Approval'?'Pending approval':g.status==='Rejected'?'Rejected':g.status==='Cancelled'?'Cancelled':'Not approved';
export const grnStatusLabel=(g:Grn)=>g.status==='Posted'?'Approved / Posted':g.status;
/** Accepted value at the PO line price and tax (or the Direct GRN purchase rate); free units carry no value. */
export function grnValue(g:Grn,pos:PurchaseOrder[]){
 const po=pos.find(p=>p.id===g.poId);let known=true;
 const total=g.lines.reduce((n,l)=>{const line=po?.items.find(i=>i.itemId===l.itemId),price=line?.unitPrice??l.rate;if(price==null){known=false;return n}return n+paidAccepted(l)*price*(1+(line?.taxPct??0)/100)},0);
 return known?total:undefined;
}
export function grnRows(grns:Grn[],f:GrnFilters){
 return grns.filter(g=>inPeriod(day(g.at),f.from,f.to)&&g.store===f.store&&(f.supplier==='All suppliers'||g.vendor===f.supplier)&&(!f.grnNo.trim()||g.id.toLowerCase().includes(f.grnNo.trim().toLowerCase()))&&(!f.poNo.trim()||(g.poId??'').toLowerCase().includes(f.poNo.trim().toLowerCase()))&&(f.itemId==='All PO items'||g.lines.some(l=>l.itemId===f.itemId))&&(f.status==='All statuses'||g.status===f.status)&&(f.approval==='All approval statuses'||approvalStatus(g)===f.approval));
}
export const grnQty=(g:Grn,key:'accepted'|'rejected'|'quarantined')=>!g.lines.every(inspected)?'Pending verification':`${sumBy(g.lines,key)}${isPosted(g)?'':' · proposed'}`;
export const grnFilterText=(f:GrnFilters)=>`Date Range: ${fmtDate(f.from)}–${fmtDate(f.to)} · Store: ${f.store} · Supplier: ${f.supplier} · GRN Number: ${f.grnNo||'All GRNs'} · Purchase Order Number: ${f.poNo||'All POs'} · Item: ${f.itemId} · GRN Status: ${f.status} · Approval Status: ${f.approval}`;
export type GrnGroup={key:string;label:string;grns:Grn[];posted:number;unposted:number;postedQty:string;postedValue:number};
function group(grns:Grn[],pos:PurchaseOrder[],keyOf:(g:Grn)=>string,labelOf:(key:string)=>string):GrnGroup[]{
 const map=new Map<string,Grn[]>();grns.forEach(g=>map.set(keyOf(g),[...(map.get(keyOf(g))??[]),g]));
 return [...map.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([key,list])=>{const posted=list.filter(isPosted);return {key,label:labelOf(key),grns:list,posted:posted.length,unposted:list.length-posted.length,postedQty:posted.length?qtyText(posted.flatMap(g=>g.lines.map(l=>({itemId:l.itemId,qty:l.accepted??0})))):'—',postedValue:posted.reduce((n,g)=>n+(grnValue(g,pos)??0),0)}});
}
export const dailyGroups=(grns:Grn[],pos:PurchaseOrder[])=>group(grns,pos,g=>day(g.at),k=>fmtDate(k));
export function monthlyGroups(grns:Grn[],pos:PurchaseOrder[],f:GrnFilters){
 return group(grns,pos,g=>g.at.slice(0,7),k=>{
  const start=`${k}-01`,end=dayjs(start).endOf('month').format('YYYY-MM-DD');
  const from=f.from>start?f.from:start,to=f.to&&f.to<end?f.to:end;
  const partial=from!==start||to!==end;
  return `${dayjs(start).format('MMM YYYY')}${partial?` · ${from.slice(8)}–${to.slice(8)}`:''}`;
 });
}

// ─── Output ─────────────────────────────────────────────────────────────────
export function toCsv(doc:ReportDoc){
 const cell=(v:string|number)=>{const s=String(v);return /[",\n]/.test(s)?`"${s.replace(/"/g,'""')}"`:s};
 return [doc.title,doc.meta,`Applied filters: ${doc.filters}`,'',doc.columns.map(c=>cell(c.title)).join(','),...doc.rows.map(r=>doc.columns.map(c=>cell(r[c.key]??'')).join(',')),'',...doc.notes].join('\r\n');
}
