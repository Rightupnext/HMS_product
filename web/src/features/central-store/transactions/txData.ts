// Illustrative hospital stock transactions. Quantities are shown in each item's own unit.
import {batchStatus,fmtDate,fmtTime,nextMovementNo,saleable,storeBatches,storeItems,storeMovements} from '../storeData';
import {qtyText,type Activity} from '../purchase/purchaseData';
import type {Indent,IndentLine} from '../indentData';

export type IssueStatus='Draft'|'Issued'|'Partially Issued'|'Cancelled';
// approved/previous are captured when the issue is confirmed; drafts read live indent balances.
export type IssueLine={itemId:string;batch:string;qty:number;approved?:number;previous?:number};
export type StockIssue={id:string;indentId:string;department:string;requestedBy:string;date:string;time:string;issuedBy:string;status:IssueStatus;remarks:string;lines:IssueLine[];activity:Activity[];appliedToStock?:boolean};

export type ReturnStatus='Draft'|'Pending Verification'|'Accepted'|'Partially Accepted'|'Rejected';
export type Condition='Good'|'Damaged'|'Expired';
export type Decision='Accept'|'Partially Accept'|'Reject';
export type ReturnAllocation={condition:Condition;qty:number;reason:string;remarks:string};
export type ReturnLine={itemId:string;batch:string;qty:number;allocations:ReturnAllocation[]};
export type IssueReturn={id:string;issueId:string;department:string;date:string;time:string;returnedBy:string;receivedBy:string;status:ReturnStatus;remarks:string;lines:ReturnLine[];verificationNotes:string;decision?:Decision;verifiedBy?:string;verifiedAt?:string;appliedToStock?:boolean;activity:Activity[]};

export const issueStatuses:IssueStatus[]=['Draft','Issued','Partially Issued','Cancelled'];
export const returnStatuses:ReturnStatus[]=['Draft','Pending Verification','Accepted','Partially Accepted','Rejected'];
export const conditions:Condition[]=['Good','Damaged','Expired'];
export const decisions:Decision[]=['Accept','Partially Accept','Reject'];
export const issueColor:Record<IssueStatus,string>={Draft:'default',Issued:'green','Partially Issued':'gold',Cancelled:'default'};
export const returnColor:Record<ReturnStatus,string>={Draft:'default','Pending Verification':'purple',Accepted:'green','Partially Accepted':'gold',Rejected:'red'};
export const departmentInfo:Record<string,{name:string;code:string}>={ICU:{name:'Intensive Care Unit (ICU)',code:'DEPT-ICU'},'General Ward':{name:'General Ward',code:'DEPT-GW'},Laboratory:{name:'Laboratory',code:'DEPT-LAB'},'Operation Theatre':{name:'Operation Theatre (OT)',code:'DEPT-OT'},Pharmacy:{name:'Pharmacy',code:'DEPT-PHA'}};

const act=(at:string,activity:string,staff:string,details:string):Activity=>({at,activity,staff,details});
const SM='Store Manager';

export const seedIssues:StockIssue[]=[
 {id:'ISS-2026-0121',indentId:'IND-2026-0142',department:'ICU',requestedBy:'ICU Nurse In-charge',date:'2026-10-28',time:'09:40',issuedBy:SM,status:'Draft',remarks:'Complete remaining approved syringe quantity for ICU.',lines:[{itemId:'ST-001',batch:'SY-026',qty:10}],activity:[act('2026-10-28T09:40','Draft saved',SM,'No inventory effect')]},
 {id:'ISS-2026-0118',indentId:'IND-2026-0142',department:'ICU',requestedBy:'ICU Nurse In-charge',date:'2026-10-25',time:'10:00',issuedBy:SM,status:'Partially Issued',remarks:'Partial fulfilment; remaining syringes may be issued in a new linked transaction.',lines:[{itemId:'ST-001',batch:'SY-026',qty:20,approved:30,previous:0},{itemId:'ST-003',batch:'SG-024',qty:10,approved:10,previous:0}],activity:[act('2026-10-25T09:30','Draft saved',SM,'No inventory effect'),act('2026-10-25T10:00','Issue confirmed',SM,'20 packs + 10 boxes issued; batch ledger references retained')]},
 {id:'ISS-2026-0117',indentId:'IND-2026-0137',department:'General Ward',requestedBy:'Ward Staff · Demo',date:'2026-10-24',time:'15:00',issuedBy:'R. Meena',status:'Issued',remarks:'Ward syringe supply.',lines:[{itemId:'ST-001',batch:'SY-026',qty:10,approved:10,previous:0}],activity:[act('2026-10-24T14:40','Draft saved','R. Meena','No inventory effect'),act('2026-10-24T15:00','Issue confirmed','R. Meena','10 packs issued; batch ledger references retained')]},
 {id:'ISS-2026-0116',indentId:'IND-2026-0136',department:'Laboratory',requestedBy:'Laboratory Staff · Demo',date:'2026-10-23',time:'11:00',issuedBy:'R. Meena',status:'Cancelled',remarks:'Cancelled before confirmation; requirement withdrawn.',lines:[{itemId:'ST-004',batch:'',qty:5}],activity:[act('2026-10-23T10:30','Draft saved','R. Meena','No inventory effect'),act('2026-10-23T11:00','Draft cancelled','R. Meena','No inventory effect')]}
];

export const seedReturns:IssueReturn[]=[
 {id:'IRT-2026-0021',issueId:'ISS-2026-0118',department:'ICU',date:'2026-10-28',time:'12:10',returnedBy:'ICU Nurse In-charge',receivedBy:SM,status:'Draft',remarks:'Unused gloves from ICU trolley.',verificationNotes:'',lines:[{itemId:'ST-003',batch:'SG-024',qty:2,allocations:[{condition:'Good',qty:2,reason:'Unused gloves',remarks:'Boxes unopened'}]}],activity:[act('2026-10-28T12:10','Draft saved',SM,'None; draft return')]},
 {id:'IRT-2026-0020',issueId:'ISS-2026-0118',department:'ICU',date:'2026-10-28',time:'11:30',returnedBy:'ICU Nurse In-charge',receivedBy:SM,status:'Pending Verification',remarks:'Inspect returned packs before deciding whether they are usable.',verificationNotes:'',lines:[{itemId:'ST-001',batch:'SY-026',qty:3,allocations:[{condition:'Good',qty:2,reason:'Unused supplies',remarks:'Sealed packs; subject to inspection'},{condition:'Damaged',qty:1,reason:'Damaged packaging',remarks:'Keep separate from usable stock'}]}],activity:[act('2026-10-28T11:30','Return submitted',SM,'None; pending inspection')]},
 {id:'IRT-2026-0019',issueId:'ISS-2026-0117',department:'General Ward',date:'2026-10-26',time:'14:00',returnedBy:'Ward Staff · Demo',receivedBy:'R. Meena',status:'Accepted',decision:'Accept',verifiedBy:'R. Meena',verifiedAt:'2026-10-26T14:00',remarks:'Unused syringe packs returned from ward.',verificationNotes:'5 sealed packs inspected and accepted as usable.',lines:[{itemId:'ST-001',batch:'SY-026',qty:5,allocations:[{condition:'Good',qty:5,reason:'Unused supplies',remarks:'Sealed packs'}]}],activity:[act('2026-10-26T13:40','Return submitted','R. Meena','None; pending inspection'),act('2026-10-26T14:00','Return accepted','R. Meena','5 packs added to usable stock')]}
];

// Calculations
export const itemOf=(id:string)=>storeItems.find(i=>i.id===id);
export const unitOf=(id:string)=>itemOf(id)?.unit.toLowerCase()??'';
export const fmtDateTime=(at:string)=>`${fmtDate(at)} · ${fmtTime(at)}`;
export const isConfirmed=(i:StockIssue)=>i.status==='Issued'||i.status==='Partially Issued';
export const isAcceptedReturn=(r:IssueReturn)=>r.status==='Accepted'||r.status==='Partially Accepted';
export const countsAsReturned=(r:IssueReturn)=>r.status==='Pending Verification'||isAcceptedReturn(r);
export const remainingOf=(l:IndentLine)=>Math.max(0,(l.approved??0)-(l.issued??0));
export const issuableIndent=(i:Indent)=>(i.status==='Approved'||i.status==='Partially Issued')&&i.items.some(l=>remainingOf(l)>0);
export const issueText=(lines:{itemId:string;qty:number}[])=>qtyText(Object.values(lines.reduce<Record<string,{itemId:string;qty:number}>>((m,l)=>{m[l.itemId]={itemId:l.itemId,qty:(m[l.itemId]?.qty??0)+l.qty};return m},{})));
export const eligibleBatches=(itemId:string)=>storeBatches.filter(b=>b.itemId===itemId&&!b.blocked&&b.available>0&&batchStatus(b)!=='Expired');
export const goodQty=(l:ReturnLine)=>l.allocations.filter(a=>a.condition==='Good').reduce((n,a)=>n+a.qty,0);
export const returnReasons=(r:IssueReturn)=>[...new Set(r.lines.flatMap(l=>l.allocations.map(a=>a.reason)).filter(Boolean))].join(' / ')||'Not recorded';
export const issuedFor=(issue:StockIssue,itemId:string,batch:string)=>issue.lines.filter(l=>l.itemId===itemId&&l.batch===batch).reduce((n,l)=>n+l.qty,0);
// Pending returns count here too, so the same units are not returned twice.
export const returnedFor=(returns:IssueReturn[],issueId:string,itemId:string,batch:string,excludeId?:string)=>returns.filter(r=>r.issueId===issueId&&r.id!==excludeId&&countsAsReturned(r)).reduce((n,r)=>n+r.lines.filter(l=>l.itemId===itemId&&l.batch===batch).reduce((s,l)=>s+l.qty,0),0);
export function suggestedDecision(r:IssueReturn):Decision{const good=r.lines.reduce((n,l)=>n+goodQty(l),0),all=r.lines.reduce((n,l)=>n+l.qty,0);return good===0?'Reject':good===all?'Accept':'Partially Accept'}

export type DeptRow={key:string;department:string;itemId:string;received:number;returned:number;balance:number;last:string};
export type DeptTxn={key:string;at:string;kind:'Stock Issue'|'Issue Return';reference:string;department:string;itemId:string;batch:string;received:number;returned:number;status:string};
export function deptTransactions(issues:StockIssue[],returns:IssueReturn[]):DeptTxn[]{
 return [
  ...issues.filter(isConfirmed).flatMap(i=>i.lines.map((l,n)=>({key:`${i.id}-${n}`,at:`${i.date}T${i.time}`,kind:'Stock Issue' as const,reference:i.id,department:i.department,itemId:l.itemId,batch:l.batch,received:l.qty,returned:0,status:'Confirmed'}))),
  ...returns.filter(isAcceptedReturn).flatMap(r=>r.lines.map((l,n)=>({key:`${r.id}-${n}`,at:r.verifiedAt??`${r.date}T${r.time}`,kind:'Issue Return' as const,reference:r.id,department:r.department,itemId:l.itemId,batch:l.batch,received:0,returned:l.qty,status:r.status})))
 ].sort((a,b)=>a.at.localeCompare(b.at));
}
// Recorded balance = confirmed issues less accepted returns. Physical stock is not verified.
export function deptRows(txns:DeptTxn[]):DeptRow[]{
 const map=new Map<string,DeptRow>();
 txns.forEach(t=>{const key=t.department+'|'+t.itemId,row=map.get(key)??{key,department:t.department,itemId:t.itemId,received:0,returned:0,balance:0,last:t.at};row.received+=t.received;row.returned+=t.returned;row.balance=row.received-row.returned;if(t.at>row.last)row.last=t.at;map.set(key,row)});
 return [...map.values()];
}

// Stock posting happens once per confirmed issue or verified return.
export function applyIssueToStock(issue:StockIssue){
 issue.lines.forEach((l,n)=>{
  const item=itemOf(l.itemId),mvId=`MV-${issue.id}-${n}`;
  if(!item||l.qty<=0||storeMovements.some(m=>m.id===mvId))return;
  if(item.batchTracked){const b=storeBatches.find(x=>x.itemId===l.itemId&&x.id===l.batch);if(b)b.available=Math.max(0,b.available-l.qty)}
  else item.stockWithoutBatch=Math.max(0,(item.stockWithoutBatch??0)-l.qty);
  storeMovements.push({id:mvId,no:nextMovementNo(),batch:l.batch||undefined,location:'Central Store',sourceRef:issue.indentId,itemId:item.id,at:`${issue.date}T${issue.time}`,type:'Stock Issue',reference:issue.id,qtyIn:0,qtyOut:l.qty,balance:saleable(item),by:issue.issuedBy,source:`${issue.department} · Indent ${issue.indentId}${l.batch?' · Batch '+l.batch:''}`,remarks:'Issued against approved indent.'});
 });
}
export function applyReturnToStock(r:IssueReturn){
 r.lines.forEach((l,n)=>{
  const item=itemOf(l.itemId),good=goodQty(l),mvId=`MV-${r.id}-${n}`;
  if(!item||good<=0||storeMovements.some(m=>m.id===mvId))return;
  if(item.batchTracked){const b=storeBatches.find(x=>x.itemId===l.itemId&&x.id===l.batch);if(b)b.available+=good}
  else item.stockWithoutBatch=(item.stockWithoutBatch??0)+good;
  storeMovements.push({id:mvId,no:nextMovementNo(),batch:l.batch||undefined,location:'Central Store',sourceRef:r.issueId,itemId:item.id,at:r.verifiedAt??`${r.date}T${r.time}`,type:'Issue Return',reference:r.id,qtyIn:good,qtyOut:0,balance:saleable(item),by:r.verifiedBy??r.receivedBy,source:`${r.department} · Return against ${r.issueId}`,remarks:good<l.qty?`${l.qty-good} ${unitOf(l.itemId)} segregated as non-usable.`:'Inspected and confirmed usable.'});
 });
}
