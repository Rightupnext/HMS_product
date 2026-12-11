import {useState} from 'react';
import {Alert,App,Button,Card,Empty,Input,Space,Table} from 'antd';
import {ArrowLeftOutlined,EditOutlined} from '@ant-design/icons';
import {fmtDate} from '../storeData';
import {InfoPanel} from '../purchase/purchaseUi';
import {adjType,blockSelfApproval,currentStock,difference,itemOf,signed,unitOf,type Adjustment} from './adjData';
import {fmtDateTime} from './txData';
import {ConfirmDialog,hospitalCaption} from './txUi';
import type {AdjustmentStore} from './useAdjustmentStore';
import type {StoreNav} from '../CentralStoreWorkspace';

type Pending='approve'|'reject'|'post'|null;

export default function StockAdjustmentDetails({adj,store,userName,go}:{adj?:Adjustment;store:AdjustmentStore;userName:string;go:StoreNav}){
 const {modal,message}=App.useApp();
 const [review,setReview]=useState(adj?.reviewRemarks??''),[rejection,setRejection]=useState(adj?.rejectionReason??''),[dialog,setDialog]=useState<Pending>(null);
 if(!adj)return <Card className="cs-card"><Empty description="Stock adjustment not found."/><Button onClick={()=>go({view:'adjustment'})}>Back to Stock Adjustment</Button></Card>;
 const item=itemOf(adj.itemId),unit=unitOf(adj.itemId),diff=difference(adj),now=currentStock(adj.itemId,adj.batch),pending=adj.status==='Pending Approval',awaitingPost=adj.status==='Approved'&&!adj.posted;
 const self=blockSelfApproval&&adj.requestedBy===userName&&(pending||awaitingPost);
 const batchText=adj.batch?`Batch ${adj.batch}`:'Batch not applicable';
 const run=async(fn:()=>Promise<string|undefined|false>)=>{setDialog(null);const error=await fn();if(error)message.error(error)};
 const activity=[...adj.activity.map(a=>({key:a.at+a.activity,at:fmtDateTime(a.at),action:a.activity,staff:a.staff,effect:a.details})),...(pending?[{key:'p',at:'Not recorded',action:'Approval / Posting',staff:'Not approved / Not posted',effect:'No ledger change'}]:awaitingPost?[{key:'p',at:'Not recorded',action:'Posting',staff:'Not posted',effect:'No ledger change'}]:[])];
 const cancel=()=>modal.confirm({title:`Cancel draft ${adj.id}?`,content:'The draft is kept as Cancelled. Stock is unchanged.',okText:'Cancel Draft',okButtonProps:{danger:true},cancelText:'Keep Draft',onOk:()=>store.cancelAdjustment(adj.id)});
 return <div className="cs-stack">
  <p className="cs-caption">{hospitalCaption}</p>
  <Space wrap>
   <Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'adjustment'})}>Back to Stock Adjustment</Button>
   {adj.status==='Draft'&&<><Button icon={<EditOutlined aria-hidden="true"/>} onClick={()=>go({view:'adjustment-edit',adjustmentId:adj.id})}>Edit Draft</Button><Button type="primary" onClick={()=>store.submitAdjustment(adj.id)}>Submit for Approval</Button><Button danger onClick={cancel}>Cancel Draft</Button></>}
  </Space>
  <InfoPanel title="Adjustment Summary" rows={[
   ['Item / Code',`${item?.name} / ${adj.itemId} · Unit: ${unit}`],
   ['Batch / Store location',`${adj.batch||'Not applicable'} / ${adj.location}`],
   ['Adjustment date / Requested by',`${fmtDate(adj.date)} / ${adj.requestedBy}`],
   ['Approval / Posting status',`${adj.status} / ${adj.posted?'Posted':'Not posted'}`],
   ['Approved by / Posted by',`${adj.status==='Approved'?adj.approvedBy:adj.status==='Rejected'?`Rejected by ${adj.approvedBy}`:'Not yet approved'} / ${adj.postedBy??'Not posted'}`],
   ['Reason',adj.reason],
   ['Detailed remarks / Evidence',`${adj.remarks}${adj.evidence?` ${adj.evidence}.`:' No evidence attached.'}`],
   ...(adj.status==='Rejected'?[['Rejection reason',adj.rejectionReason] as [string,string]]:[])
  ]}/>
  <Card className="cs-card" title="Count and Correction">
   <Table className="cs-table" rowKey="id" dataSource={[adj]} pagination={false} scroll={{x:720}} columns={[
    {title:'System Stock Snapshot',render:()=>`${adj.systemStock} ${unit}`},
    {title:'Physical Count',render:()=>`${adj.physical} ${unit}`},
    {title:'Calculated Difference',render:()=>`${signed(diff)} ${unit}`},
    {title:'Adjustment Type',render:()=>adjType(adj)},
    {title:adj.posted?'Balance After Posting':'Revised Balance if Posted',render:()=>`${adj.physical} ${unit}`}
   ]}/>
   {!adj.posted&&adj.status!=='Rejected'&&adj.status!=='Cancelled'&&(now===adj.systemStock?<p className="cs-caption cs-table-note">Current ledger remains {now} {unit}. Check for stock changes after the count; if the balance changed, recalculate and obtain renewed review.</p>:<Alert className="cs-table-note" type="warning" showIcon title={`Ledger changed since the count: now ${now} ${unit}`} description="Posting is blocked. Recount, then submit a new adjustment for review."/>)}
  </Card>
  {pending&&<div className="cs-form-grid cs-form-grid-2 cs-no-top">
   <div className="cs-field"><label htmlFor="cs-adj-review">Review Remarks</label><Input id="cs-adj-review" maxLength={300} placeholder="Review the count sheet and verify the discrepancy." value={review} onChange={e=>setReview(e.target.value)}/></div>
   <div className="cs-field"><label htmlFor="cs-adj-reject">Rejection Reason · required on rejection</label><Input id="cs-adj-reject" maxLength={200} placeholder="Enter reason when rejecting" value={rejection} onChange={e=>setRejection(e.target.value)}/></div>
  </div>}
  {self&&<Alert type="warning" showIcon title="Self-approval is blocked" description="You requested this adjustment. Another authorized user must review and post it (separation of duties)."/>}
  <Card className="cs-card" title="Adjustment Activity">
   <Table className="cs-table" rowKey="key" pagination={false} scroll={{x:720}} dataSource={activity} columns={[{title:'Date & Time',dataIndex:'at'},{title:'Action',dataIndex:'action'},{title:'Staff',dataIndex:'staff'},{title:'Stock Effect',dataIndex:'effect'}]}/>
  </Card>
  {pending&&<Space wrap><Button danger disabled={self} onClick={()=>rejection.trim()?setDialog('reject'):message.error('Enter the rejection reason.')}>Reject</Button><Button type="primary" disabled={self} onClick={()=>setDialog('approve')}>Approve</Button></Space>}
  {awaitingPost&&<Space wrap><Button type="primary" disabled={self||now!==adj.systemStock} onClick={()=>setDialog('post')}>Post Adjustment</Button></Space>}
  {(pending||awaitingPost)&&<p className="cs-caption">Approve opens confirmation. Approving alone does not post stock; an authorized posting action is required. Self-approval is blocked where separation of duties applies.</p>}
  <ConfirmDialog open={dialog==='approve'} title="Approve Stock Adjustment?" confirmText="Confirm Approval" onCancel={()=>setDialog(null)} onConfirm={()=>run(()=>store.approveAdjustment(adj.id,review))}
   note="Approval records the review decision only. Inventory remains unchanged until this approved adjustment is posted by an authorized user. Block self-approval where configured."
   rows={[['Adjustment',adj.id],['Item / Batch',`${item?.name} · ${adj.itemId} / ${batchText}`],['Current / Physical count',`${adj.systemStock} ${unit} / ${adj.physical} ${unit}`],['Proposed correction',`${adjType(adj)} by ${Math.abs(diff)} ${unit} → ${adj.physical} ${unit} after authorized posting`],['Reason',adj.reason],['Requested / Approving user',`${adj.requestedBy} / ${userName}`]]}/>
  <ConfirmDialog open={dialog==='reject'} danger title="Reject Stock Adjustment?" confirmText="Confirm Rejection" onCancel={()=>setDialog(null)} onConfirm={()=>run(()=>store.rejectAdjustment(adj.id,rejection,review))}
   note="Rejection closes this adjustment with no ledger change. A recount requires a new adjustment."
   rows={[['Adjustment',adj.id],['Item / Batch',`${item?.name} · ${adj.itemId} / ${batchText}`],['Rejection reason',rejection],['Requested / Reviewing user',`${adj.requestedBy} / ${userName}`]]}/>
  <ConfirmDialog open={dialog==='post'} title="Post Stock Adjustment?" confirmText="Confirm & Post" onCancel={()=>setDialog(null)} onConfirm={()=>run(()=>store.postAdjustment(adj.id))}
   note="Posting updates the ledger once and creates a Stock Adjustment movement. It cannot be edited afterwards; corrections need a new adjustment."
   rows={[['Adjustment',adj.id],['Item / Batch',`${item?.name} · ${adj.itemId} / ${batchText}`],['Ledger now / after posting',`${now} ${unit} → ${adj.physical} ${unit} (${signed(diff)})`],['Approved by',adj.approvedBy??'—']]}/>
 </div>
}
