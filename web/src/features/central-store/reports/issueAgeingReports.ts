// Issue and stock-ageing reports. Issues are confirmed supply records (returns stay separate);
// ageing is measured from posted receipt dates, with expiry assessed independently.
import dayjs from 'dayjs';
import {fmtDate,storeBatches,storeItems,storeMovements,storeToday} from '../storeData';
import {qtyText} from '../purchase/purchaseData';
import {isAcceptedReturn,isConfirmed,type IssueReturn,type StockIssue} from '../transactions/txData';
import {daysBetween,unitOf} from './reportData';

// ─── Issue report ───────────────────────────────────────────────────────────
export type IssueFilters={from:string;to:string;store:string;department:string;itemId:string;issueNo:string;issueType:string;status:string};
export const defaultIssueFilters:IssueFilters={from:'2026-10-01',get to(){return storeToday},store:'Central Store',department:'All departments',itemId:'All issued items',issueNo:'',issueType:'Department Indent',status:'Confirmed issues'};
export const issueStatusOptions=['Confirmed issues','Issued','Partially Issued','Draft','Cancelled','All statuses'];
export type IssueRow={key:string;issue:StockIssue;itemId:string;batch:string;qty:number};
const statusMatch=(i:StockIssue,s:string)=>s==='All statuses'||(s==='Confirmed issues'?isConfirmed(i):i.status===s);
export function issueRows(issues:StockIssue[],f:IssueFilters):IssueRow[]{
 return issues.filter(i=>i.date>=f.from&&i.date<=f.to&&(f.department==='All departments'||i.department===f.department)&&(!f.issueNo.trim()||i.id.toLowerCase().includes(f.issueNo.trim().toLowerCase()))&&statusMatch(i,f.status))
  .flatMap(i=>i.lines.filter(l=>l.qty>0&&(f.itemId==='All issued items'||l.itemId===f.itemId)).map((l,n)=>({key:`${i.id}-${n}`,issue:i,itemId:l.itemId,batch:l.batch,qty:l.qty})));
}
export const issueFilterText=(f:IssueFilters)=>`Date Range: ${dayjs(f.from).format('DD')}–${fmtDate(f.to)} · Store: ${f.store} · Department: ${f.department} · Item: ${f.itemId==='All issued items'?'All issued items':`${storeItems.find(i=>i.id===f.itemId)?.name} / ${f.itemId}`} · Issue Number: ${f.issueNo||'All issues'} · Issue Type: ${f.issueType} · Transaction Status: ${f.status}`;
export const returnsFor=(returns:IssueReturn[],issueIds:string[])=>returns.filter(r=>issueIds.includes(r.issueId));
export const returnState=(r:IssueReturn)=>r.status==='Pending Verification'?'pending':r.status==='Draft'?'draft':r.status.toLowerCase();
export function issueNotes(rows:IssueRow[],returns:IssueReturn[]){
 const ids=[...new Set(rows.map(r=>r.issue.id))],rel=returnsFor(returns,ids);
 const total=qtyText(rows.map(r=>({itemId:r.itemId,qty:r.qty})));
 return [`${ids.length} ${ids.length===1?'confirmed issue has':'issues have'} ${rows.length} item ${rows.length===1?'row':'rows'}: ${total}. Do not add unlike units or count the document twice. Pending / draft returns do not reduce the historical issue totals.`,
  `Source: ${[...new Set(rows.map(r=>`${r.issue.id} / ${r.issue.indentId}`))].join(', ')||'no issues'}.${rel.length?` Returns ${rel.map(r=>`${r.id} ${returnState(r)}`).join('; ')}.`:' No returns recorded against these issues.'}`];
}
export type DeptIssueRow={key:string;department:string;itemId:string;issued:number;returned:number;refs:string[]};
export function deptIssueRows(rows:IssueRow[],returns:IssueReturn[]):DeptIssueRow[]{
 const map=new Map<string,DeptIssueRow>();
 rows.forEach(r=>{const key=r.issue.department+'|'+r.itemId,row=map.get(key)??{key,department:r.issue.department,itemId:r.itemId,issued:0,returned:0,refs:[]};row.issued+=r.qty;if(!row.refs.includes(r.issue.id))row.refs.push(r.issue.id);map.set(key,row)});
 // Only accepted returns against the reported issues count; pending and draft returns stay separate.
 returnsFor(returns,[...new Set(rows.map(r=>r.issue.id))]).filter(isAcceptedReturn).forEach(ret=>ret.lines.forEach(l=>{const row=map.get(ret.department+'|'+l.itemId);if(row)row.returned+=l.qty}));
 return [...map.values()].sort((a,b)=>a.department.localeCompare(b.department)||a.itemId.localeCompare(b.itemId));
}

// ─── Stock ageing ───────────────────────────────────────────────────────────
export const ageBuckets=['0–30 Days','31–60 Days','61–90 Days','91–180 Days','More Than 180 Days'] as const;
export type AgeBucket=typeof ageBuckets[number]|'Needs Review';
export const ageRanges=['All + Needs Review',...ageBuckets,'Needs Review'];
export const expiryStatuses=['All statuses','Active','Near Expiry','Expired','Depleted','Not applicable'];
export type AgeingFilters={store:string;category:string;itemId:string;batch:string;range:string;expiryFrom:string;expiryTo:string;expiry:string;asOf:string};
export const defaultAgeingFilters:AgeingFilters={store:'Central Store',category:'All categories',itemId:'All items',batch:'',range:'All + Needs Review',expiryFrom:'',expiryTo:'',expiry:'All statuses',get asOf(){return storeToday}};
export type AgeingRow={key:string;itemId:string;name:string;batch:string;receipt?:string;receiptRef?:string;expiry?:string;available:number|null;age:number|null;bucket:AgeBucket;expiryStatus:string;mapped:boolean};
const bucketOf=(age:number):AgeBucket=>age<=30?'0–30 Days':age<=60?'31–60 Days':age<=90?'61–90 Days':age<=180?'91–180 Days':'More Than 180 Days';
const expiryOf=(expiry:string|undefined,available:number|null,asOf:string)=>!expiry?'Not applicable':expiry<asOf?'Expired':available===0?'Depleted':daysBetween(asOf,expiry)<=30?'Near Expiry':'Active';
/** One row per batch (or per untracked item). Rows without a verified receipt date and balance stay in Needs Review. */
export function ageingRows(f:AgeingFilters):AgeingRow[]{
 const items=storeItems.filter(i=>i.location===f.store&&(f.category==='All categories'||i.category===f.category)&&(f.itemId==='All items'||i.id===f.itemId));
 const rows=items.flatMap((item):AgeingRow[]=>{
  if(!item.batchTracked)return [{key:item.id,itemId:item.id,name:item.name,batch:'Not batch-tracked',available:item.stockWithoutBatch??0,age:null,bucket:'Needs Review' as AgeBucket,expiryStatus:'Not applicable',mapped:false}];
  const known=storeBatches.filter(b=>b.itemId===item.id).map(b=>{const age=b.grnPosted&&b.grnPosted<=f.asOf?daysBetween(b.grnPosted,f.asOf):null;return {key:item.id+b.id,itemId:item.id,name:item.name,batch:b.id,receipt:b.grnPosted||undefined,receiptRef:b.grn,expiry:b.expiry,available:b.available,age,bucket:age==null?'Needs Review' as AgeBucket:bucketOf(age),expiryStatus:expiryOf(b.expiry,b.available,f.asOf),mapped:true}});
  const ledgerOnly=storeMovements.filter(m=>m.itemId===item.id&&m.type==='Stock Receipt (GRN)'&&m.batch&&m.at.slice(0,10)<=f.asOf&&!known.some(k=>k.batch===m.batch)).map(m=>{const age=daysBetween(m.at.slice(0,10),f.asOf);return {key:item.id+m.batch,itemId:item.id,name:item.name,batch:m.batch!,receipt:m.at.slice(0,10),receiptRef:m.reference,expiry:m.expiry,available:null,age,bucket:bucketOf(age),expiryStatus:expiryOf(m.expiry,null,f.asOf),mapped:false}});
  return [...known,...ledgerOnly];
 });
 return rows.filter(r=>(!f.batch.trim()||r.batch.toLowerCase().includes(f.batch.trim().toLowerCase()))&&(f.range==='All + Needs Review'||r.bucket===f.range)&&(!f.expiryFrom||(r.expiry??'')>=f.expiryFrom)&&(!f.expiryTo||(!!r.expiry&&r.expiry<=f.expiryTo))&&(f.expiry==='All statuses'||r.expiryStatus===f.expiry));
}
export const ageingFilterText=(f:AgeingFilters)=>`Store: ${f.store} · Item Category: ${f.category} · Item: ${f.itemId==='All items'?'All items':`${storeItems.find(i=>i.id===f.itemId)?.name} / ${f.itemId}`} · Batch Number: ${f.batch||'All batches'} · Stock Ageing Range: ${f.range} · Expiry Date Range: ${f.expiryFrom||f.expiryTo?`${f.expiryFrom?fmtDate(f.expiryFrom):'Any'}–${f.expiryTo?fmtDate(f.expiryTo):'Any'}`:'All expiry dates'} · Expiry Status: ${f.expiry} · As-of Date: ${fmtDate(f.asOf)}`;
export const availableText=(r:AgeingRow)=>r.available==null?'Unavailable':`${r.available} ${unitOf(r.itemId)}`;
export const daysToExpiry=(r:AgeingRow,asOf:string)=>r.expiry?daysBetween(asOf,r.expiry):null;
/** Verified quantity per bucket comes only from rows with both a receipt date and a recorded balance. */
export function distribution(rows:AgeingRow[]){
 const unknown=rows.filter(r=>r.bucket==='Needs Review'||r.available==null);
 return ageBuckets.map(bucket=>{
  const verified=rows.filter(r=>r.bucket===bucket&&r.available!=null);
  return {bucket,verified,qty:verified.length?qtyText(verified.map(r=>({itemId:r.itemId,qty:r.available!}))):unknown.length?'Not assessable':'0',
   coverage:verified.length?`${verified.map(r=>r.batch).join(', ')} · posted receipt date known${unknown.length?'; other batches incomplete':''}`:unknown.length?'Incomplete receipt-date / batch-balance coverage':'No batches recorded in this bucket'};
 });
}
export function ageingNotes(rows:AgeingRow[],asOf:string){
 const known=rows.filter(r=>r.age!=null).slice(0,3).map(r=>`${r.batch}: ${dayjs(asOf).format('DD MMM')} − ${dayjs(r.receipt).format('DD MMM')} = ${r.age} ${r.age===1?'day':'days'}`);
 const gaps=rows.filter(r=>r.bucket==='Needs Review'||r.available==null).map(r=>`${r.batch==='Not batch-tracked'?r.itemId:r.batch} has no verified ${r.receipt?'batch balance':r.available==null?'receipt date / batch balance':'receipt date'}`);
 return [`Age = as-of date minus the posted GRN receipt date. ${known.join('. ')}${known.length?'.':''} ${gaps.length?gaps.join('; ')+' in this snapshot.':''} Old age alone does not mean expired. Warning thresholds follow configured policy.`,
  `Source: ${rows.map(r=>`${r.batch}${r.receiptRef?' / '+r.receiptRef:''}${r.available!=null?`: ${r.available} ${unitOf(r.itemId)}`:''}`).join('; ')||'no batches'}.`];
}
