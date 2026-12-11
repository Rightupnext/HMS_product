import {useState} from 'react';
import {App,Button,Card,Empty,Space,Table} from 'antd';
import {ArrowLeftOutlined,EditOutlined} from '@ant-design/icons';
import {fmtDate} from '../storeData';
import {qtyText} from '../purchase/purchaseData';
import {ActivityTable,InfoPanel} from '../purchase/purchaseUi';
import type {Indent} from '../indentData';
import {isConfirmed,issuableIndent,itemOf,unitOf,type IssueLine,type StockIssue} from './txData';
import {hospitalCaption} from './txUi';
import StockIssueConfirm from './StockIssueConfirm';
import type {TransactionStore} from './useTransactionStore';
import type {StoreNav} from '../CentralStoreWorkspace';

export default function StockIssueDetails({issue,store,indents,go}:{issue?:StockIssue;store:TransactionStore;indents:Indent[];go:StoreNav}){
 const {modal}=App.useApp();
 const [confirming,setConfirming]=useState(false);
 if(!issue)return <Card className="cs-card"><Empty description="Stock issue not found."/><Button onClick={()=>go({view:'issue'})}>Back to Stock Issue</Button></Card>;
 const indent=indents.find(i=>i.id===issue.indentId),confirmed=isConfirmed(issue);
 // Confirmed issues keep the balances captured when they posted; drafts show live indent balances.
 const approved=(l:IssueLine)=>confirmed?l.approved??0:indent?.items.find(i=>i.itemId===l.itemId)?.approved??0;
 const previous=(l:IssueLine)=>confirmed?l.previous??0:indent?.items.find(i=>i.itemId===l.itemId)?.issued??0;
 const thisItem=(l:IssueLine)=>issue.lines.filter(x=>x.itemId===l.itemId).reduce((n,x)=>n+x.qty,0);
 const remaining=(l:IssueLine)=>Math.max(0,approved(l)-previous(l)-thisItem(l));
 const outstanding=[...new Map(issue.lines.map(l=>[l.itemId,{itemId:l.itemId,qty:remaining(l)}])).values()].filter(x=>x.qty>0);
 const statusText=issue.status==='Partially Issued'?`Partially Issued · ${qtyText(outstanding)} approved quantity remains outstanding`:issue.status==='Issued'?'Issued · all approved quantities on the indent are issued':issue.status==='Draft'?'Draft · no inventory effect until confirmed':'Cancelled · no inventory effect';
 const confirm=()=>setConfirming(true);
 const cancel=()=>modal.confirm({title:`Cancel draft ${issue.id}?`,content:'The draft is kept as Cancelled for traceability. Inventory is unchanged.',okText:'Cancel Draft',okButtonProps:{danger:true},cancelText:'Keep Draft',onOk:()=>store.cancelIssue(issue.id)});
 return <div className="cs-stack">
  <p className="cs-caption">{hospitalCaption}</p>
  <Space wrap>
   <Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'issue'})}>Back to Stock Issue</Button>
   <Button type="primary" onClick={()=>go({view:'indent-details',indentId:issue.indentId})}>View Linked Indent</Button>
   {issue.status==='Draft'&&<><Button icon={<EditOutlined aria-hidden="true"/>} onClick={()=>go({view:'issue-edit',issueId:issue.id})}>Edit Draft</Button><Button type="primary" onClick={confirm}>Confirm Issue</Button><Button danger onClick={cancel}>Cancel Draft</Button></>}
  </Space>
  <InfoPanel title="Issue Summary" rows={[
   ['Linked indent / Department',`${issue.indentId} / ${issue.department}`],
   ['Issue date / Issued by',`${fmtDate(issue.date)}, ${issue.time} / ${issue.issuedBy}`],
   ['Status',statusText],
   ['Remarks',issue.remarks||'Not recorded']
  ]}/>
  <Card className="cs-card" title="Issued Items">
   <Table className="cs-table" rowKey={l=>l.itemId+l.batch} dataSource={issue.lines} pagination={false} scroll={{x:960}} columns={[
    {title:'Item / Code',render:(_:unknown,l:IssueLine)=><span className="cs-cell-stack"><span>{itemOf(l.itemId)?.name}</span><small>{l.itemId}</small></span>},
    {title:'Approved Qty',render:(_:unknown,l:IssueLine)=>approved(l)},
    {title:'Previously Issued',render:(_:unknown,l:IssueLine)=>previous(l)},
    {title:'This Issue',dataIndex:'qty'},
    {title:'Cumulative Issued',render:(_:unknown,l:IssueLine)=>previous(l)+thisItem(l)},
    {title:'Remaining Qty',render:(_:unknown,l:IssueLine)=>remaining(l)},
    {title:'Unit',render:(_:unknown,l:IssueLine)=>unitOf(l.itemId)},
    {title:'Batch',render:(_:unknown,l:IssueLine)=>l.batch||'Not batch-tracked'}
   ]}/>
   <p className="cs-caption cs-table-note">Previously Issued is measured before this transaction. {confirmed?'This confirmed issue is immutable; later returns remain separate linked records.':'Draft quantities are not issued until confirmation.'}</p>
  </Card>
  <ActivityTable title="Issue Activity" rows={issue.activity} staffTitle="Recorded By" detailTitle="Reference / Effect" fullDate/>
  <StockIssueConfirm open={confirming} issueId={issue.id} indent={indent} lines={issue.lines} onCancel={()=>setConfirming(false)} onConfirm={()=>{setConfirming(false);store.confirmIssue(issue.id)}}/>
  {confirmed&&indent&&issuableIndent(indent)&&<Space wrap><Button type="primary" onClick={()=>go({view:'issue-create',indentId:indent.id})}>Create Remaining Issue</Button></Space>}
 </div>
}
