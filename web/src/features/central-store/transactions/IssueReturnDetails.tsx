import {useState} from 'react';
import {App,Button,Card,Empty,Input,Select,Space,Table} from 'antd';
import {ArrowLeftOutlined,EditOutlined} from '@ant-design/icons';
import {fmtDate} from '../storeData';
import {InfoPanel} from '../purchase/purchaseUi';
import {decisions,fmtDateTime,goodQty,isAcceptedReturn,issuedFor,itemOf,returnedFor,suggestedDecision,unitOf,type Decision,type IssueReturn,type ReturnLine} from './txData';
import {ConfirmDialog,hospitalCaption} from './txUi';
import type {TransactionStore} from './useTransactionStore';
import type {StoreNav} from '../CentralStoreWorkspace';

const conditionNote={Good:'Confirm eligibility under store policy before acceptance.',Damaged:'Keep non-usable; record rejection and route to the approved stock-handling process.',Expired:'Not usable; segregate for expired-stock disposal.'};

export default function IssueReturnDetails({ret,store,go}:{ret?:IssueReturn;store:TransactionStore;go:StoreNav}){
 const {message}=App.useApp();
 const [confirming,setConfirming]=useState<Decision|null>(null);
 const [notes,setNotes]=useState(ret?.verificationNotes??''),[decision,setDecision]=useState<Decision|undefined>(ret?.decision??(ret?suggestedDecision(ret):undefined));
 if(!ret)return <Card className="cs-card"><Empty description="Issue return not found."/><Button onClick={()=>go({view:'returns'})}>Back to Issue Return</Button></Card>;
 const issue=store.issues.find(i=>i.id===ret.issueId),pending=ret.status==='Pending Verification';
 const issued=(l:ReturnLine)=>issue?issuedFor(issue,l.itemId,l.batch):0;
 const previous=(l:ReturnLine)=>returnedFor(store.returns,ret.issueId,l.itemId,l.batch,ret.id);
 const nonUsable=(l:ReturnLine)=>l.allocations.filter(a=>a.condition!=='Good').map(a=>`${a.qty} ${a.condition.toLowerCase()}`).join(' + ')||'0';
 function verify(d:Decision|undefined){
  if(!d){message.error('Select a decision.');return}
  if(!notes.trim()){message.error('Enter verification notes before completing the inspection.');return}
  setConfirming(d);
 }
 const decided={Accept:'Accepted',['Partially Accept']:'Partially Accepted',Reject:'Rejected'} as const;
 const recorded=(l:ReturnLine)=>`${l.qty} ${unitOf(l.itemId)}: ${[`${goodQty(l)} proposed usable`,...l.allocations.filter(a=>a.condition!=='Good').map(a=>`${a.qty} ${a.condition.toLowerCase()}`)].join(', ')}`;
 const effect=(l:ReturnLine)=>confirming==='Reject'?'No usable stock added; returned goods remain segregated':`Add ${goodQty(l)} usable ${unitOf(l.itemId)} only${l.qty>goodQty(l)?`; ${l.qty-goodQty(l)} non-usable ${unitOf(l.itemId)} remain segregated`:''}`;
 const activity=[...ret.activity.map(a=>({key:a.at+a.activity,at:fmtDateTime(a.at),activity:a.activity,staff:a.staff,effect:a.details})),...(isAcceptedReturn(ret)||ret.status==='Rejected'?[]:[{key:'pending',at:'Not recorded',activity:'Verification / posting',staff:'Not yet verified',effect:'No stock movement yet'}])];
 return <div className="cs-stack">
  <p className="cs-caption">{hospitalCaption}</p>
  <Space wrap>
   <Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'returns'})}>Back to Issue Return</Button>
   <Button type="primary" onClick={()=>go({view:'issue-details',issueId:ret.issueId})}>View Original Issue</Button>
   {ret.status==='Draft'&&<Button icon={<EditOutlined aria-hidden="true"/>} onClick={()=>go({view:'return-edit',returnId:ret.id})}>Edit Draft</Button>}
  </Space>
  <InfoPanel title="Return Summary" rows={[
   ['Original issue / Department',`${ret.issueId} / ${ret.department}`],
   ['Return date / Returned by',`${fmtDate(ret.date)}, ${ret.time} / ${ret.returnedBy||'Not recorded'}`],
   ['Received by / Verified by',`${ret.receivedBy} / ${ret.verifiedBy??'Not yet verified'}`],
   ['Inventory status',isAcceptedReturn(ret)?`Posted · ${ret.lines.map(l=>`${goodQty(l)} ${unitOf(l.itemId)}`).join(' + ')} added to usable stock`:ret.status==='Rejected'?'Rejected · no increase in usable stock':'Not posted · no increase in usable stock']
  ]}/>
  <Card className="cs-card" title="Returned Items">
   <Table className="cs-table" rowKey={l=>l.itemId+l.batch} dataSource={ret.lines} pagination={false} scroll={{x:940}} columns={[
    {title:'Item / Batch',render:(_:unknown,l:ReturnLine)=><span className="cs-cell-stack"><span>{itemOf(l.itemId)?.name}</span><small>{l.itemId}{l.batch?' / '+l.batch:''}</small></span>},
    {title:'Originally Issued',render:(_:unknown,l:ReturnLine)=>issued(l)},
    {title:'Previously Returned',render:(_:unknown,l:ReturnLine)=>previous(l)},
    {title:'New Return',dataIndex:'qty'},
    {title:isAcceptedReturn(ret)?'Usable Accepted':'Proposed Usable Acceptance',render:(_:unknown,l:ReturnLine)=>goodQty(l)},
    {title:'Non-usable / Rejected',render:(_:unknown,l:ReturnLine)=>nonUsable(l)},
    {title:'Unit',render:(_:unknown,l:ReturnLine)=>unitOf(l.itemId)}
   ]}/>
  </Card>
  <InfoPanel title="Inspection decision" rows={[
   ...ret.lines.flatMap(l=>l.allocations.map(a=>[`${a.condition} condition · ${a.qty} ${unitOf(l.itemId)}`+(ret.lines.length>1?` (${l.itemId})`:''),`${a.remarks?a.remarks+'. ':''}${conditionNote[a.condition]}`] as [string,string])),
   ...ret.lines.map(l=>['Returnable balance'+(ret.lines.length>1?` (${l.itemId})`:''),`${issued(l)} originally issued − ${previous(l)+l.qty} recorded returned = ${issued(l)-previous(l)-l.qty} ${unitOf(l.itemId)}; do not return the same units twice.`] as [string,string])
  ]}/>
  {pending?<Card className="cs-card">
   <div className="cs-form-grid cs-form-grid-2 cs-no-top">
    <div className="cs-field"><label htmlFor="cs-irt-notes">Verification Notes *</label><Input id="cs-irt-notes" maxLength={300} placeholder="Record the inspection outcome" value={notes} onChange={e=>setNotes(e.target.value)}/></div>
    <div className="cs-field"><label htmlFor="cs-irt-decision">Decision *</label><Select showSearch optionFilterProp="label" id="cs-irt-decision" value={decision} onChange={setDecision} options={decisions.map(value=>({value,label:value}))}/></div>
   </div>
   <p className="cs-caption cs-form-hint">Decision choices: Accept, Partially Accept, Reject. Use Verify Return to complete inspection; confirmation is required before usable stock changes.</p>
  </Card>:ret.verificationNotes&&<InfoPanel title="Verification" rows={[['Decision',ret.decision??ret.status],['Verification notes',ret.verificationNotes]]}/>}
  <Card className="cs-card" title="Return Activity">
   <Table className="cs-table" rowKey="key" pagination={false} scroll={{x:720}} dataSource={activity} columns={[{title:'Date & Time',dataIndex:'at'},{title:'Activity',dataIndex:'activity'},{title:'Staff',dataIndex:'staff'},{title:'Inventory Effect',dataIndex:'effect'}]}/>
  </Card>
  {pending&&<Space wrap><Button onClick={()=>verify(decision)}>Verify Return</Button><Button danger onClick={()=>verify('Reject')}>Reject</Button>{suggestedDecision(ret)!=='Reject'&&<Button type="primary" onClick={()=>{setDecision(suggestedDecision(ret));verify(suggestedDecision(ret))}}>{suggestedDecision(ret)}</Button>}</Space>}
  <ConfirmDialog open={!!confirming} title="Confirm Return Verification?" confirmText={confirming==='Reject'?'Confirm Rejection':'Confirm Return'} danger={confirming==='Reject'} onCancel={()=>setConfirming(null)} onConfirm={async()=>{const d=confirming!;setConfirming(null);const error=await store.verifyReturn(ret.id,d,notes);if(error)message.error(error)}}
   note="Confirm only after inspecting condition and quantity. Preserve the original issue, return and non-usable goods disposition history."
   rows={[['Return / Original Issue',`${ret.id} / ${ret.issueId}`],['Department',ret.department],...ret.lines.flatMap(l=>[['Item / Batch',`${itemOf(l.itemId)?.name} · ${l.itemId}${l.batch?' / '+l.batch:''}`],['Recorded return',recorded(l)],['Stock effect',effect(l)]] as [string,string][]),['Decision',confirming?`${decided[confirming]} · record verifier and confirmation time`:'']]}/>
 </div>
}
