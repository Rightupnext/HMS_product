import {useEffect,useState} from 'react';
import {App} from 'antd';
import {storeToday} from '../storeData';
import {nextId,nowStamp,qtyText,seedPos,seedPrs,type Activity,type PurchaseOrder,type PurchaseRequest} from './purchaseData';
import {lastSnapshot,onSnapshot,serverMode,useRemote} from '../serverSync';
import {acceptedFor,applyGrnToStock,postingBlockers,seedGrns,sumBy,type Grn,type GrnAllocation,type PolicyCheck,type QtyCheck} from './grnData';

export type PrInput=Pick<PurchaseRequest,'requiredBy'|'priority'|'source'|'remarks'|'items'>;
export type PoInput=Pick<PurchaseOrder,'vendor'|'linkedPr'|'expected'|'location'|'notes'|'items'>;
export type GrnInput=Omit<Grn,'id'|'status'|'activity'|'verificationRemarks'|'qtyCheck'|'policyCheck'|'verifiedBy'|'verifiedAt'|'postedBy'|'postedAt'|'appliedToStock'|'createdAt'>;
export type Verification={lines:GrnAllocation[];verificationRemarks:string;qtyCheck:QtyCheck;policyCheck:PolicyCheck};

function read<T>(key:string,fallback:T):T{try{const v=JSON.parse(localStorage.getItem('prems.central-store.'+key)||'null');return Array.isArray(v)?v as T:fallback}catch{return fallback}}
function write(key:string,value:unknown){try{localStorage.setItem('prems.central-store.'+key,JSON.stringify(value))}catch{}}
const initialGrns=()=>{if(serverMode)return lastSnapshot()?.grns??[];const all=read<Grn[]>('grns.v2',seedGrns);all.filter(g=>g.appliedToStock).forEach(applyGrnToStock);return all};

export function usePurchaseStore(userName:string){
 const {message}=App.useApp();
 const remote=useRemote();
 // Server mode keeps no browser copy: records come from the API snapshot only.
 const [prs,setPrs]=useState<PurchaseRequest[]>(()=>serverMode?lastSnapshot()?.prs??[]:read('prs',seedPrs));
 const [pos,setPos]=useState<PurchaseOrder[]>(()=>serverMode?lastSnapshot()?.pos??[]:read('pos',seedPos));
 const [grns,setGrns]=useState<Grn[]>(initialGrns);
 useEffect(()=>serverMode?onSnapshot(s=>{setPrs(s.prs);setPos(s.pos);setGrns(s.grns)}):undefined,[]);
 useEffect(()=>{if(!serverMode)write('prs',prs)},[prs]);
 useEffect(()=>{if(!serverMode)write('pos',pos)},[pos]);
 useEffect(()=>{if(!serverMode)write('grns.v2',grns)},[grns]);
 const log=(activity:string,details:string):Activity=>({at:nowStamp(),activity,staff:userName,details});

 async function savePr(existingId:string|undefined,data:PrInput,submit:boolean):Promise<string|undefined>{
  if(serverMode)return (await remote(existingId?'PUT':'POST',existingId?`/purchase-requests/${existingId}`:'/purchase-requests',{data,submit},r=>submit?`${r.id} submitted for review.`:`${r.id} saved as draft.`))?.id;
  const existing=prs.find(p=>p.id===existingId),id=existing?.id??nextId('PR',prs.map(p=>p.id));
  const next:PurchaseRequest={...data,id,date:existing?.date??storeToday,requestedBy:existing?.requestedBy??userName,status:submit?'Submitted':'Draft',activity:[...(existing?.activity??[]),log(existing?'Draft updated':'Draft saved','Request saved; stock unchanged.'),...(submit?[log('Submitted','Sent for review.')]:[])]};
  setPrs(all=>existing?all.map(p=>p.id===id?next:p):[next,...all]);
  message.success(submit?`${id} submitted for review.`:`${id} saved as draft.`);
  return id;
 }
 async function submitPr(id:string){if(serverMode){await remote('POST',`/purchase-requests/${id}/submit`,undefined,`${id} submitted for review.`);return}setPrs(all=>all.map(p=>p.id===id&&p.status==='Draft'?{...p,status:'Submitted',activity:[...p.activity,log('Submitted','Sent for review.')]}:p));message.success(`${id} submitted for review.`)}
 async function deletePr(id:string){if(serverMode){await remote('DELETE',`/purchase-requests/${id}`,undefined,`Draft ${id} deleted. Stock unchanged.`);return}setPrs(all=>all.filter(p=>!(p.id===id&&p.status==='Draft')));message.success(`Draft ${id} deleted. Stock unchanged.`)}
 async function reviewPr(id:string,approve:boolean){
  if(serverMode){await remote('POST',`/purchase-requests/${id}/review`,{approve},`${id} ${approve?'approved':'rejected'}.`);return}
  const stamp=nowStamp(),label=`${approve?'Approved':'Rejected'} · ${userName} · ${new Date(stamp).toLocaleString('en-GB',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})}`;
  setPrs(all=>all.map(p=>p.id!==id||!['Submitted','Under Review'].includes(p.status)?p:{...p,status:approve?'Approved':'Rejected',review:label,items:p.items.map(l=>({...l,approved:approve?l.requested:0})),activity:[...p.activity,log(approve?'Approved':'Rejected',approve?qtyText(p.items.map(l=>({itemId:l.itemId,qty:l.requested})))+' approved.':'Request rejected; stock unchanged.')]}));
  message.success(`${id} ${approve?'approved':'rejected'}.`);
 }

 async function savePo(existingId:string|undefined,data:PoInput,submit:boolean):Promise<string|undefined>{
  if(serverMode)return (await remote(existingId?'PUT':'POST',existingId?`/purchase-orders/${existingId}`:'/purchase-orders',{data,submit},r=>submit?`${r.id} submitted for approval.`:`${r.id} saved as draft.`))?.id;
  const existing=pos.find(p=>p.id===existingId),id=existing?.id??nextId('PO',pos.map(p=>p.id));
  const next:PurchaseOrder={...data,id,date:existing?.date??storeToday,paymentTerms:existing?.paymentTerms??'Not configured',status:submit?'Pending Approval':'Draft',activity:[...(existing?.activity??[]),log(existing?'Draft updated':'Draft saved',data.linkedPr?`Created from ${data.linkedPr}.`:'Manual PO created.'),...(submit?[log('Submitted for approval','Awaiting authorised approval.')]:[])]};
  setPos(all=>existing?all.map(p=>p.id===id?next:p):[next,...all]);
  // Converted requests keep the linked PO so the same order is not created twice.
  if(data.linkedPr&&!existing)setPrs(all=>all.map(p=>p.id===data.linkedPr?{...p,status:'Converted to PO',linkedPo:id,activity:[...p.activity,log('Converted to PO',`Linked to ${id}.`)]}:p));
  message.success(submit?`${id} submitted for approval.`:`${id} saved as draft.`);
  return id;
 }
 async function advancePo(id:string,to:'Pending Approval'|'Approved'|'Sent to Vendor'){
  if(serverMode){await remote('POST',`/purchase-orders/${id}/status`,{to},`${id} · ${to}.`);return}
  const text={'Pending Approval':['Submitted for approval','Awaiting authorised approval.'],Approved:['PO approved','Authorized approval recorded.'],'Sent to Vendor':['Sent to Vendor','Order history retained.']}[to];
  setPos(all=>all.map(p=>p.id===id?{...p,status:to,activity:[...p.activity,log(text[0],text[1])]}:p));
  message.success(`${id} · ${to}.`);
 }

 async function saveGrn(existingId:string|undefined,data:GrnInput,submit:boolean):Promise<string|undefined>{
  if(serverMode)return (await remote(existingId?'PUT':'POST',existingId?`/grns/${existingId}`:'/grns',{data,submit},r=>submit?`${r.id} submitted for verification. Inventory unchanged.`:`${r.id} saved as draft. Inventory unchanged.`))?.id;
  const existing=grns.find(g=>g.id===existingId),id=existing?.id??nextId('GRN',grns.map(g=>g.id));
  const keep=existing&&existing.status!=='Draft';
  const next:Grn={...data,id,status:submit?(keep?existing!.status:'Submitted'):'Draft',createdAt:existing?.createdAt??nowStamp(),verificationRemarks:existing?.verificationRemarks??'',qtyCheck:existing?.qtyCheck??'Review required',policyCheck:existing?.policyCheck??'Confirm configured requirements',activity:[...(existing?.activity??[]),log(submit&&!keep?'Delivery recorded':existing?'Receipt updated':'Draft saved',submit?'None · submitted for verification':'None · draft receipt')]};
  setGrns(all=>existing?all.map(g=>g.id===id?next:g):[next,...all]);
  if(submit&&!keep&&data.poId)setPos(all=>all.map(p=>p.id===data.poId?{...p,activity:[...p.activity,log('Delivery recorded',`${id} awaiting verification.`)]}:p));
  message.success(submit?`${id} submitted for verification. Inventory unchanged.`:`${id} saved as draft. Inventory unchanged.`);
  return id;
 }
 // Saving inspection keeps stock unchanged; it moves a submitted receipt into verification.
 async function saveVerification(id:string,v:Verification){
  if(serverMode){await remote('POST',`/grns/${id}/verification`,v,`${id} verification saved. Stock unchanged.`);return}
  setGrns(all=>all.map(g=>g.id!==id||!['Submitted','Under Verification','Pending Approval'].includes(g.status)?g:{...g,...v,status:g.status==='Submitted'?'Under Verification':g.status,activity:[...g.activity,log('Inspection saved','None · under verification')]}));
  message.success(`${id} verification saved. Stock unchanged.`);
 }
 async function submitForApproval(id:string,v:Verification):Promise<string[]>{
  if(serverMode){const r=await remote('POST',`/grns/${id}/submit-approval`,v,r=>r.blockers?.length?'Verification saved. Resolve the listed items before approval.':`${id} verified and submitted for approval. Stock unchanged.`);return r?r.blockers??[]:['The request failed. Try again.']}
  const g=grns.find(x=>x.id===id);if(!g)return ['GRN not found.'];
  const next={...g,...v},blockers=postingBlockers(next,pos.find(p=>p.id===g.poId),grns);
  if(blockers.length){setGrns(all=>all.map(x=>x.id===id?{...next,status:x.status==='Submitted'?'Under Verification':x.status}:x));return blockers}
  setGrns(all=>all.map(x=>x.id===id?{...next,status:'Pending Approval',verifiedBy:userName,verifiedAt:nowStamp(),activity:[...x.activity,log('Verified','None · pending approval')]}:x));
  message.success(`${id} verified and submitted for approval. Stock unchanged.`);
  return [];
 }
 // Returns an error to show, undefined on success, or false when the server error was already shown.
 async function postGrn(id:string):Promise<string|undefined|false>{
  if(serverMode){const r=await remote('POST',`/grns/${id}/post`,undefined,`${id} posted. Accepted stock added to usable inventory.`);return r?undefined:false}
  const g=grns.find(x=>x.id===id),po=pos.find(p=>p.id===g?.poId);
  if(!g||g.status!=='Pending Approval')return 'Only verified GRNs pending approval can be posted.';
  const blockers=postingBlockers(g,po,grns);if(blockers.length)return blockers[0];
  const at=nowStamp(),accepted=sumBy(g.lines,'accepted');
  const posted:Grn={...g,status:'Posted',postedBy:userName,postedAt:at,appliedToStock:true,activity:[...g.activity,log('Approved and posted',`${accepted} added to usable stock`)]};
  applyGrnToStock(posted);
  const after=grns.map(x=>x.id===id?posted:x);
  setGrns(after);
  if(po){const full=po.items.every(l=>acceptedFor(after,po.id,l.itemId)>=l.ordered);setPos(all=>all.map(p=>p.id===po.id?{...p,activity:[...p.activity,log(full?'Receipt completed':'Partial receipt posted',`${id}; ${accepted} accepted.`)]}:p))}
  message.success(`${id} posted. ${accepted} added to ${g.store}.`);
  return undefined;
 }
 return {prs,pos,grns,savePr,submitPr,deletePr,reviewPr,savePo,advancePo,saveGrn,saveVerification,submitForApproval,postGrn};
}
export type PurchaseStore=ReturnType<typeof usePurchaseStore>;
