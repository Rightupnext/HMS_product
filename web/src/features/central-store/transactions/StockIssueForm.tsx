import {useEffect,useRef,useState} from 'react';
import {Alert,Button,Card,DatePicker,Input,InputNumber,Select,Space,Table} from 'antd';
import {ArrowLeftOutlined} from '@ant-design/icons';
import dayjs from 'dayjs';
import {fmtDate,saleable,storeToday} from '../storeData';
import {qtyText} from '../purchase/purchaseData';
import {InfoPanel} from '../purchase/purchaseUi';
import type {Indent} from '../indentData';
import {eligibleBatches,isConfirmed,issuableIndent,issueText,itemOf,remainingOf,unitOf,type IssueLine,type StockIssue} from './txData';
import {issueErrors,type IssueInput,type TransactionStore} from './useTransactionStore';
import {hospitalCaption} from './txUi';
import StockIssueConfirm from './StockIssueConfirm';
import type {StoreNav} from '../CentralStoreWorkspace';

type Row=IssueLine&{key:number};
let rowKey=0;
const row=(l:Partial<IssueLine>&{itemId:string}):Row=>({key:++rowKey,batch:'',qty:0,...l});
const linesFor=(indent?:Indent)=>indent?indent.items.filter(l=>remainingOf(l)>0).map(l=>row({itemId:l.itemId,batch:eligibleBatches(l.itemId)[0]?.id??''})):[];

export default function StockIssueForm({issue,indentId,store,indents,userName,go,onSave,onDirty}:{issue?:StockIssue;indentId?:string;store:TransactionStore;indents:Indent[];userName:string;go:StoreNav;onSave:(data:IssueInput,confirm:boolean)=>void;onDirty:(dirty:boolean)=>void}){
 const eligible=indents.filter(i=>issuableIndent(i)||i.id===issue?.indentId);
 const [draft,setDraft]=useState(()=>issue?{indentId:issue.indentId,date:issue.date,remarks:issue.remarks,lines:issue.lines.map(l=>row(l))}:{indentId:eligible.some(i=>i.id===indentId)?indentId!:'',date:storeToday,remarks:'',lines:linesFor(eligible.find(i=>i.id===indentId))});
 const [errors,setErrors]=useState<string[]>([]),[confirming,setConfirming]=useState(false);
 const baseline=useRef(JSON.stringify(draft)),dirty=JSON.stringify(draft)!==baseline.current;
 useEffect(()=>{onDirty(dirty)},[dirty]);
 useEffect(()=>()=>onDirty(false),[]);
 const indent=indents.find(i=>i.id===draft.indentId);
 const setRow=(key:number,patch:Partial<IssueLine>)=>setDraft(d=>({...d,lines:d.lines.map(l=>l.key===key?{...l,...patch}:l)}));
 const lineOf=(itemId:string)=>indent?.items.find(i=>i.itemId===itemId);
 const earlier=store.issues.filter(i=>i.indentId===draft.indentId&&isConfirmed(i)&&i.id!==issue?.id);
 const data=():IssueInput=>({indentId:draft.indentId,date:draft.date,remarks:draft.remarks.trim(),lines:draft.lines.map(({key,...l})=>l)});
 const commit=(confirm:boolean)=>{setConfirming(false);baseline.current=JSON.stringify(draft);onDirty(false);onSave(data(),confirm)};
 function save(confirm:boolean){
  const e=confirm?issueErrors(indent,draft.lines.filter(l=>l.qty>0),draft.date):!draft.indentId?['Select an approved indent with quantities still due.']:[];
  setErrors(e);if(e.length)return;
  if(confirm)setConfirming(true);else commit(false);
 }
 const selection=indent?indent.items.map(l=>{const item=itemOf(l.itemId),qty=draft.lines.filter(x=>x.itemId===l.itemId).reduce((n,x)=>n+x.qty,0);return remainingOf(l)===0?`${item?.name}: approved ${l.approved??0} ${unitOf(l.itemId)}, previously issued ${l.issued??0}, remaining 0.`:qty>0?`${item?.name} selected.`:`${item?.name}: not selected.`}).join(' '):'Select a linked indent.';
 return <div className="cs-stack">
  <p className="cs-caption">{hospitalCaption}</p>
  <Space wrap><Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'issue'})}>Back to Stock Issue</Button></Space>
  <Card className="cs-card">
   {errors.length>0&&<Alert className="cs-form-alert" type="error" showIcon title="Check the issue details" description={<ul>{errors.map(e=><li key={e}>{e}</li>)}</ul>}/>}
   <div className="cs-form-grid cs-form-grid-3">
    <div className="cs-field"><label htmlFor="cs-iss-id">Issue ID</label><Input id="cs-iss-id" readOnly value={issue?.id??'Assigned on save'}/></div>
    <div className="cs-field"><label htmlFor="cs-iss-indent">Linked Indent *</label><Select showSearch optionFilterProp="label" id="cs-iss-indent" placeholder="Select approved indent" disabled={!!issue} value={draft.indentId||undefined} onChange={id=>setDraft(d=>({...d,indentId:id,lines:linesFor(indents.find(i=>i.id===id))}))} options={eligible.map(i=>({value:i.id,label:`${i.id} · ${i.department}`}))}/></div>
    <div className="cs-field"><label htmlFor="cs-iss-dept-input">Department</label><Input id="cs-iss-dept-input" readOnly value={indent?`${indent.department} · auto-filled`:'Auto-filled from indent'}/></div>
    <div className="cs-field"><label htmlFor="cs-iss-req">Requested By</label><Input id="cs-iss-req" readOnly value={indent?`${issue?.requestedBy??indent.requestedBy} · from indent`:'From indent'}/></div>
    <div className="cs-field"><label htmlFor="cs-iss-date">Issue Date *</label><DatePicker inputReadOnly placement="bottomLeft" id="cs-iss-date" format="DD MMM YYYY" value={draft.date?dayjs(draft.date):null} disabledDate={d=>d.format('YYYY-MM-DD')>storeToday} onChange={d=>setDraft(x=>({...x,date:d?.format('YYYY-MM-DD')??''}))}/></div>
    <div className="cs-field"><label htmlFor="cs-iss-by">Issued By</label><Input id="cs-iss-by" readOnly value={`${userName} · logged-in user`}/></div>
   </div>
  </Card>
  <InfoPanel title="Approved indent balance" rows={[
   ['Indent status',indent?`${indent.status} · approved quantities remain eligible`:'No indent selected'],
   ['Approval / earlier issue',indent?`${qtyText(indent.items.map(l=>({itemId:l.itemId,qty:l.approved??0})))} approved${earlier.length?'; '+earlier.map(i=>`${i.id} issued ${issueText(i.lines)}`).join('; '):'; no earlier confirmed issue'}.`:'—'],
   ['Selection',selection]
  ]}/>
  <Card className="cs-card" title="Items to Issue">
   <Table className="cs-table cs-edit-table" rowKey="key" dataSource={draft.lines} pagination={false} scroll={{x:1160}} locale={{emptyText:indent?'No approved quantities remain on this indent.':'Select a linked indent to load approved items.'}} columns={[
    {title:'Item / Code',render:(_:unknown,l:Row)=><span className="cs-cell-stack"><span>{itemOf(l.itemId)?.name}</span><small>{l.itemId}</small></span>},
    {title:'Available Store Stock',render:(_:unknown,l:Row)=>{const i=itemOf(l.itemId);return i?`${saleable(i)} ${unitOf(i.id)}`:'—'}},
    {title:'Approved Qty',render:(_:unknown,l:Row)=>lineOf(l.itemId)?.approved??0},
    {title:'Previously Issued',render:(_:unknown,l:Row)=>lineOf(l.itemId)?.issued??0},
    {title:'Remaining Qty',render:(_:unknown,l:Row)=>{const x=lineOf(l.itemId);return x?remainingOf(x):0}},
    {title:'Issue Qty *',width:120,render:(_:unknown,l:Row)=><InputNumber aria-label="Issue quantity" min={0} precision={0} value={l.qty} onChange={v=>setRow(l.key,{qty:Number(v)||0})} style={{width:'100%'}}/>},
    {title:'Unit',render:(_:unknown,l:Row)=>unitOf(l.itemId)},
    {title:'Batch *',width:220,render:(_:unknown,l:Row)=>itemOf(l.itemId)?.batchTracked?<Select showSearch optionFilterProp="label" aria-label="Issue batch" placeholder={eligibleBatches(l.itemId).length?'Select batch':'No eligible batch'} value={l.batch||undefined} onChange={batch=>setRow(l.key,{batch})} options={eligibleBatches(l.itemId).map(b=>({value:b.id,label:`${b.id} · ${b.available} avail · exp ${fmtDate(b.expiry)}`}))} style={{width:'100%'}}/>:'Not batch-tracked'},
    {title:'Action',render:(_:unknown,l:Row)=>itemOf(l.itemId)?.batchTracked?draft.lines.filter(x=>x.itemId===l.itemId)[0]?.key===l.key?<Button type="link" size="small" disabled={eligibleBatches(l.itemId).length<2} onClick={()=>setDraft(d=>({...d,lines:[...d.lines,row({itemId:l.itemId})]}))}>Split batch</Button>:<Button type="link" size="small" danger onClick={()=>setDraft(d=>({...d,lines:d.lines.filter(x=>x.key!==l.key)}))}>Remove</Button>:'—'}
   ]}/>
   <p className="cs-caption cs-table-note">Remaining = approved − all previously confirmed issues. Use eligible, saleable batch stock only; expired or blocked stock is unavailable.</p>
  </Card>
  <div className="cs-field"><label htmlFor="cs-iss-remarks">Remarks</label><Input id="cs-iss-remarks" maxLength={300} value={draft.remarks} onChange={e=>setDraft(d=>({...d,remarks:e.target.value}))}/></div>
  <p className="cs-caption">For several batches, split the item into batch allocations; their combined issue quantity must remain within the item limit.</p>
  <Space wrap><Button onClick={()=>save(false)}>Save as Draft</Button><Button onClick={()=>go(issue?{view:'issue-details',issueId:issue.id}:{view:'issue'})}>Cancel</Button><Button type="primary" onClick={()=>save(true)}>Confirm Issue</Button></Space>
  <p className="cs-caption">Draft: no inventory effect. Confirm Issue opens the review dialog, then posts once, updates stock and the linked indent.</p>
  <StockIssueConfirm open={confirming} issueId={issue?.id} indent={indent} lines={draft.lines} onCancel={()=>setConfirming(false)} onConfirm={()=>commit(true)}/>
 </div>
}
