import {useEffect,useState} from 'react';
import {App} from 'antd';
import {nextId,nowStamp,type Activity} from '../purchase/purchaseData';
import {lastSnapshot,onSnapshot,serverMode,useRemote} from '../serverSync';
import {applyAdjustmentToStock,blockSelfApproval,currentStock,difference,seedAdjustments,signed,unitOf,type Adjustment} from './adjData';

export type AdjInput=Pick<Adjustment,'date'|'location'|'itemId'|'batch'|'systemStock'|'physical'|'reason'|'remarks'|'evidence'>;

function read(fallback:Adjustment[]):Adjustment[]{try{const v=JSON.parse(localStorage.getItem('prems.central-store.adjustments')||'null');return Array.isArray(v)?v:fallback}catch{return fallback}}

export function useAdjustmentStore(userName:string){
 const {message}=App.useApp();
 const remote=useRemote();
 const [adjustments,setAdjustments]=useState<Adjustment[]>(()=>{if(serverMode)return lastSnapshot()?.adjustments??[];const all=read(seedAdjustments);all.filter(a=>a.appliedToStock).forEach(applyAdjustmentToStock);return all});
 useEffect(()=>serverMode?onSnapshot(s=>setAdjustments(s.adjustments)):undefined,[]);
 useEffect(()=>{if(serverMode)return;try{localStorage.setItem('prems.central-store.adjustments',JSON.stringify(adjustments))}catch{}},[adjustments]);
 const log=(activity:string,details:string):Activity=>({at:nowStamp(),activity,staff:userName,details});
 const patch=(id:string,fn:(a:Adjustment)=>Adjustment)=>setAdjustments(all=>all.map(a=>a.id===id?fn(a):a));

 async function saveAdjustment(existingId:string|undefined,data:AdjInput,submit:boolean):Promise<string|undefined>{
  if(serverMode)return (await remote(existingId?'PUT':'POST',existingId?`/adjustments/${existingId}`:'/adjustments',{data,submit},r=>submit?`${r.id} submitted for approval. Stock unchanged.`:`${r.id} saved as draft. Stock unchanged.`))?.id;
  const existing=adjustments.find(a=>a.id===existingId),id=existing?.id??nextId('ADJ',adjustments.map(a=>a.id));
  const next:Adjustment={...data,id,requestedBy:existing?.requestedBy??userName,status:submit?'Pending Approval':'Draft',posted:false,reviewRemarks:'',rejectionReason:'',activity:[...(existing?.activity??[]),log(existing?'Draft updated':'Created and counted',`None; system snapshot ${data.systemStock}, physical count ${data.physical}`),...(submit?[log('Submitted for approval','None; pending independent review')]:[])]};
  setAdjustments(all=>existing?all.map(a=>a.id===id?next:a):[next,...all]);
  message.success(submit?`${id} submitted for approval. Stock unchanged.`:`${id} saved as draft. Stock unchanged.`);
  return id;
 }
 async function submitAdjustment(id:string){if(serverMode){await remote('POST',`/adjustments/${id}/submit`,undefined,`${id} submitted for approval.`);return}patch(id,a=>a.status!=='Draft'?a:{...a,status:'Pending Approval',activity:[...a.activity,log('Submitted for approval','None; pending independent review')]});message.success(`${id} submitted for approval.`)}
 async function cancelAdjustment(id:string){if(serverMode){await remote('POST',`/adjustments/${id}/cancel`,undefined,`${id} cancelled. Stock unchanged.`);return}patch(id,a=>a.status!=='Draft'?a:{...a,status:'Cancelled',activity:[...a.activity,log('Cancelled','No ledger change')]});message.success(`${id} cancelled. Stock unchanged.`)}
 const selfCheck=(a:Adjustment)=>blockSelfApproval&&a.requestedBy===userName?'Self-approval is blocked: another authorized user must review an adjustment you requested.':undefined;
 // Review actions return an error to show, undefined on success, or false when the server error was already shown.
 async function approveAdjustment(id:string,reviewRemarks:string):Promise<string|undefined|false>{
  if(serverMode)return (await remote('POST',`/adjustments/${id}/approve`,{reviewRemarks},`${id} approved. Inventory unchanged until posting.`))?undefined:false;
  const a=adjustments.find(x=>x.id===id);
  if(!a||a.status!=='Pending Approval')return 'Only adjustments pending approval can be approved.';
  const blocked=selfCheck(a);if(blocked)return blocked;
  patch(id,x=>({...x,status:'Approved',approvedBy:userName,approvedAt:nowStamp(),reviewRemarks:reviewRemarks.trim(),activity:[...x.activity,log('Approved','None; awaiting authorized posting')]}));
  message.success(`${id} approved. Inventory unchanged until posting.`);
  return undefined;
 }
 async function rejectAdjustment(id:string,reason:string,reviewRemarks:string):Promise<string|undefined|false>{
  if(serverMode)return (await remote('POST',`/adjustments/${id}/reject`,{reason,reviewRemarks},`${id} rejected. Stock unchanged.`))?undefined:false;
  const a=adjustments.find(x=>x.id===id);
  if(!a||a.status!=='Pending Approval')return 'Only adjustments pending approval can be rejected.';
  if(!reason.trim())return 'Enter the rejection reason.';
  const blocked=selfCheck(a);if(blocked)return blocked;
  patch(id,x=>({...x,status:'Rejected',approvedBy:userName,approvedAt:nowStamp(),rejectionReason:reason.trim(),reviewRemarks:reviewRemarks.trim(),activity:[...x.activity,log('Rejected',`No ledger change; ${reason.trim()}`)]}));
  message.success(`${id} rejected. Stock unchanged.`);
  return undefined;
 }
 async function postAdjustment(id:string):Promise<string|undefined|false>{
  if(serverMode)return (await remote('POST',`/adjustments/${id}/post`,undefined,`${id} posted to the stock ledger.`))?undefined:false;
  const a=adjustments.find(x=>x.id===id);
  if(!a||a.status!=='Approved'||a.posted)return 'Only approved adjustments that are not yet posted can be posted.';
  const blocked=selfCheck(a);if(blocked)return blocked;
  // Never overwrite intervening movements: the ledger must still match the counted snapshot.
  const now=currentStock(a.itemId,a.batch);
  if(now!==a.systemStock)return `Stock changed since the count (now ${now} ${unitOf(a.itemId)}). Recount and submit a new adjustment.`;
  const at=nowStamp(),posted:Adjustment={...a,posted:true,postedBy:userName,postedAt:at,appliedToStock:true,activity:[...a.activity,log('Posted',`${difference(a)<0?'Decrease':'Increase'} ${Math.abs(difference(a))} ${unitOf(a.itemId)} posted once (${signed(difference(a))})`)]};
  applyAdjustmentToStock(posted);
  setAdjustments(all=>all.map(x=>x.id===id?posted:x));
  message.success(`${id} posted. Stock now ${a.physical} ${unitOf(a.itemId)}.`);
  return undefined;
 }
 return {adjustments,saveAdjustment,submitAdjustment,cancelAdjustment,approveAdjustment,rejectAdjustment,postAdjustment};
}
export type AdjustmentStore=ReturnType<typeof useAdjustmentStore>;
