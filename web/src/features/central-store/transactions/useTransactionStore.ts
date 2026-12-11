import {useEffect,useState,type Dispatch,type SetStateAction} from 'react';
import {App} from 'antd';
import dayjs from 'dayjs';
import {fmtDate,storeBatches,storeToday} from '../storeData';
import {nextId,nowStamp,type Activity} from '../purchase/purchaseData';
import type {Indent} from '../indentData';
import {lastSnapshot,onSnapshot,serverMode,useRemote} from '../serverSync';
import {applyIssueToStock,applyReturnToStock,goodQty,isConfirmed,issueText,itemOf,remainingOf,returnedFor,issuedFor,seedIssues,seedReturns,unitOf,type Decision,type IssueLine,type IssueReturn,type ReturnLine,type StockIssue} from './txData';

export type IssueInput={indentId:string;date:string;remarks:string;lines:IssueLine[]};
export type ReturnInput={issueId:string;date:string;returnedBy:string;remarks:string;lines:ReturnLine[]};

function read<T>(key:string,fallback:T):T{try{const v=JSON.parse(localStorage.getItem('prems.central-store.'+key)||'null');return Array.isArray(v)?v as T:fallback}catch{return fallback}}
function write(key:string,value:unknown){try{localStorage.setItem('prems.central-store.'+key,JSON.stringify(value))}catch{}}

export function issueErrors(indent:Indent|undefined,lines:IssueLine[],date:string){
 const e:string[]=[];
 if(!indent)return ['Select an approved indent with quantities still due.'];
 if(!date)e.push('Enter the issue date.');else if(date>storeToday)e.push('Issue date cannot be in the future.');else if(date<indent.date)e.push('Issue date cannot be before the indent date.');
 const used=lines.filter(l=>l.qty>0);
 if(!used.length)e.push('Enter an issue quantity for at least one item.');
 const perItem=new Map<string,number>(),perBatch=new Map<string,number>();
 used.forEach(l=>{perItem.set(l.itemId,(perItem.get(l.itemId)??0)+l.qty);if(l.batch)perBatch.set(l.itemId+'|'+l.batch,(perBatch.get(l.itemId+'|'+l.batch)??0)+l.qty)});
 perItem.forEach((qty,itemId)=>{const line=indent.items.find(i=>i.itemId===itemId),item=itemOf(itemId);if(!line||!item){e.push(`${itemId} is not on the linked indent.`);return}if(qty>remainingOf(line))e.push(`${item.name}: issue quantity exceeds the remaining approved quantity (${remainingOf(line)}).`);if(!item.batchTracked&&qty>(item.stockWithoutBatch??0))e.push(`${item.name}: only ${item.stockWithoutBatch??0} ${unitOf(itemId)} available.`)});
 used.forEach(l=>{if(itemOf(l.itemId)?.batchTracked&&!l.batch)e.push(`${itemOf(l.itemId)?.name}: select an eligible batch.`)});
 perBatch.forEach((qty,key)=>{const [itemId,batch]=key.split('|'),b=storeBatches.find(x=>x.itemId===itemId&&x.id===batch);if(!b||qty>b.available)e.push(`Batch ${batch}: only ${b?.available??0} ${unitOf(itemId)} saleable stock available.`)});
 return [...new Set(e)];
}

export function useTransactionStore(userName:string,indents:Indent[],setIndents:Dispatch<SetStateAction<Indent[]>>){
 const {message}=App.useApp();
 const remote=useRemote();
 const [issues,setIssues]=useState<StockIssue[]>(()=>{if(serverMode)return lastSnapshot()?.issues??[];const all=read<StockIssue[]>('issues',seedIssues);all.filter(i=>i.appliedToStock).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).forEach(applyIssueToStock);return all});
 const [returns,setReturns]=useState<IssueReturn[]>(()=>{if(serverMode)return lastSnapshot()?.returns??[];const all=read<IssueReturn[]>('returns',seedReturns);all.filter(r=>r.appliedToStock).forEach(applyReturnToStock);return all});
 useEffect(()=>serverMode?onSnapshot(s=>{setIssues(s.issues);setReturns(s.returns)}):undefined,[]);
 useEffect(()=>{if(!serverMode)write('issues',issues)},[issues]);
 useEffect(()=>{if(!serverMode)write('returns',returns)},[returns]);
 const log=(activity:string,details:string,at=nowStamp()):Activity=>({at,activity,staff:userName,details});

 async function saveIssue(existingId:string|undefined,data:IssueInput,confirm:boolean):Promise<string|undefined>{
  if(serverMode)return (await remote(existingId?'PUT':'POST',existingId?`/issues/${existingId}`:'/issues',{data,confirm},r=>confirm?`${r.id} confirmed. Stock and the linked indent are updated.`:`${r.id} saved as draft. No inventory effect.`))?.id;
  const existing=issues.find(i=>i.id===existingId),indent=indents.find(i=>i.id===data.indentId),id=existing?.id??nextId('ISS',issues.map(i=>i.id));
  const lines=data.lines.filter(l=>l.qty>0);
  if(confirm){const errors=issueErrors(indent,lines,data.date);if(errors.length){message.error(errors[0]);return undefined}}
  const time=dayjs().format('HH:mm'),base:StockIssue={id,indentId:data.indentId,department:indent?.department??'',requestedBy:existing?.requestedBy??indent?.requestedBy??'',date:data.date,time,issuedBy:userName,status:'Draft',remarks:data.remarks,lines:confirm?lines:data.lines,activity:[...(existing?.activity??[]),log(existing?'Draft updated':'Draft saved','No inventory effect')]};
  if(!confirm){setIssues(all=>existing?all.map(i=>i.id===id?base:i):[base,...all]);message.success(`${id} saved as draft. No inventory effect.`);return id}
  return post(base,indent!,!existing);
 }
 function post(issue:StockIssue,indent:Indent,isNew:boolean){
  const lines=issue.lines.map(l=>{const line=indent.items.find(i=>i.itemId===l.itemId);return {...l,approved:line?.approved??0,previous:line?.issued??0}});
  const items=indent.items.map(l=>({...l,issued:(l.issued??0)+lines.filter(x=>x.itemId===l.itemId).reduce((n,x)=>n+x.qty,0)}));
  const full=items.every(l=>remainingOf(l)===0),text=issueText(lines),at=`${issue.date}T${issue.time}`;
  const confirmed:StockIssue={...issue,lines,status:full?'Issued':'Partially Issued',appliedToStock:true,activity:[...issue.activity,log('Issue confirmed',`${text} issued; batch ledger references retained`,at)]};
  applyIssueToStock(confirmed);
  setIssues(all=>isNew?[confirmed,...all]:all.map(i=>i.id===issue.id?confirmed:i));
  setIndents(all=>all.map(i=>i.id!==indent.id?i:{...i,items,status:full?'Issued':'Partially Issued',linkedIssue:`${issue.id} · Confirmed ${fmtDate(issue.date)}`,activity:[...i.activity,log(full?'Issued':'Partially Issued',`Confirmed issue ${issue.id}: ${text}.${full?' All approved quantities issued.':' Approved quantities remain.'}`,at)]}));
  message.success(`${issue.id} confirmed. ${text} issued to ${issue.department}.`);
  return issue.id;
 }
 async function confirmIssue(id:string){if(serverMode){await remote('POST',`/issues/${id}/confirm`,undefined,`${id} confirmed. Stock and the linked indent are updated.`);return}const issue=issues.find(i=>i.id===id),indent=indents.find(i=>i.id===issue?.indentId);if(!issue||issue.status!=='Draft')return;const errors=issueErrors(indent,issue.lines.filter(l=>l.qty>0),issue.date);if(errors.length){message.error(errors[0]);return}post({...issue,lines:issue.lines.filter(l=>l.qty>0),time:dayjs().format('HH:mm'),issuedBy:userName},indent!,false)}
 async function cancelIssue(id:string){if(serverMode){await remote('POST',`/issues/${id}/cancel`,undefined,`${id} cancelled. No inventory effect.`);return}setIssues(all=>all.map(i=>i.id===id&&i.status==='Draft'?{...i,status:'Cancelled',activity:[...i.activity,log('Draft cancelled','No inventory effect')]}:i));message.success(`${id} cancelled. No inventory effect.`)}

 async function saveReturn(existingId:string|undefined,data:ReturnInput,submit:boolean):Promise<string|undefined>{
  if(serverMode)return (await remote(existingId?'PUT':'POST',existingId?`/returns/${existingId}`:'/returns',{data,submit},r=>submit?`${r.id} submitted for verification. Usable stock unchanged.`:`${r.id} saved as draft.`))?.id;
  const existing=returns.find(r=>r.id===existingId),issue=issues.find(i=>i.id===data.issueId),id=existing?.id??nextId('IRT',returns.map(r=>r.id));
  const next:IssueReturn={...data,id,department:issue?.department??'',time:existing?.time??dayjs().format('HH:mm'),receivedBy:existing?.receivedBy??userName,status:submit?'Pending Verification':'Draft',verificationNotes:'',lines:submit?data.lines.filter(l=>l.qty>0):data.lines,activity:[...(existing?.activity??[]),log(submit?'Return submitted':existing?'Draft updated':'Draft saved',submit?'None; pending inspection':'None; draft return')]};
  setReturns(all=>existing?all.map(r=>r.id===id?next:r):[next,...all]);
  message.success(submit?`${id} submitted for verification. Usable stock unchanged.`:`${id} saved as draft.`);
  return id;
 }
 // Returns an error to show, undefined on success, or false when the server error was already shown.
 async function verifyReturn(id:string,decision:Decision,notes:string):Promise<string|undefined|false>{
  if(serverMode){const r=await remote('POST',`/returns/${id}/verify`,{decision,notes},`${id} verified · ${decision}.`);return r?undefined:false}
  const r=returns.find(x=>x.id===id),issue=issues.find(i=>i.id===r?.issueId);
  if(!r||r.status!=='Pending Verification')return 'Only returns pending verification can be verified.';
  if(!notes.trim())return 'Enter verification notes before completing the inspection.';
  if(!issue||!isConfirmed(issue))return 'The original issue is not a confirmed issue.';
  for(const l of r.lines){if(l.qty>issuedFor(issue,l.itemId,l.batch)-returnedFor(returns,issue.id,l.itemId,l.batch,r.id))return `${itemOf(l.itemId)?.name}: return exceeds the returnable balance.`}
  const good=r.lines.reduce((n,l)=>n+goodQty(l),0),all=r.lines.reduce((n,l)=>n+l.qty,0);
  if(decision==='Accept'&&good<all)return 'Damaged or expired quantities cannot be accepted as usable. Choose Partially Accept.';
  if(decision==='Partially Accept'&&(good===0||good===all))return good===0?'No good-condition quantity to accept. Choose Reject.':'All quantities are in good condition. Choose Accept.';
  const at=nowStamp(),status=decision==='Accept'?'Accepted':decision==='Partially Accept'?'Partially Accepted':'Rejected';
  const goodText=issueText(r.lines.map(l=>({itemId:l.itemId,qty:goodQty(l)})));
  const verified:IssueReturn={...r,status,decision,verificationNotes:notes.trim(),verifiedBy:userName,verifiedAt:at,appliedToStock:decision!=='Reject',activity:[...r.activity,log(decision==='Reject'?'Return rejected':`Return ${status.toLowerCase()}`,decision==='Reject'?'No stock movement; goods remain segregated':`${goodText} added to usable stock${good<all?'; non-usable quantity segregated':''}`,at)]};
  if(decision!=='Reject')applyReturnToStock(verified);
  setReturns(all=>all.map(x=>x.id===id?verified:x));
  message.success(`${id} ${status.toLowerCase()}.`);
  return undefined;
 }
 return {issues,returns,saveIssue,confirmIssue,cancelIssue,saveReturn,verifyReturn};
}
export type TransactionStore=ReturnType<typeof useTransactionStore>;
