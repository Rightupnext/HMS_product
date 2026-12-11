import {useEffect,useRef,useState} from 'react';
import {Alert,Button,Card,DatePicker,Input,InputNumber,Select,Space,Table} from 'antd';
import {ArrowLeftOutlined} from '@ant-design/icons';
import dayjs from 'dayjs';
import {storeToday} from '../storeData';
import {conditions,isConfirmed,issuedFor,itemOf,returnedFor,unitOf,type Condition,type IssueReturn,type ReturnAllocation,type ReturnLine,type StockIssue} from './txData';
import {hospitalCaption} from './txUi';
import type {ReturnInput,TransactionStore} from './useTransactionStore';
import type {StoreNav} from '../CentralStoreWorkspace';

type Alloc=ReturnAllocation&{key:number};
type Line=Omit<ReturnLine,'allocations'>&{allocations:Alloc[]};
let key=0;
const alloc=(a:Partial<ReturnAllocation>={}):Alloc=>({key:++key,condition:'Good',qty:0,reason:'',remarks:'',...a});
const linesFor=(issue?:StockIssue):Line[]=>issue?[...new Map(issue.lines.map(l=>[l.itemId+'|'+l.batch,{itemId:l.itemId,batch:l.batch,qty:0,allocations:[alloc()]}])).values()]:[];

export default function IssueReturnForm({ret,issueId,store,userName,go,onSave,onDirty}:{ret?:IssueReturn;issueId?:string;store:TransactionStore;userName:string;go:StoreNav;onSave:(data:ReturnInput,submit:boolean)=>void;onDirty:(dirty:boolean)=>void}){
 const returnable=(issue:StockIssue,l:{itemId:string;batch:string})=>issuedFor(issue,l.itemId,l.batch)-returnedFor(store.returns,issue.id,l.itemId,l.batch,ret?.id);
 const eligible=store.issues.filter(i=>(isConfirmed(i)&&i.lines.some(l=>returnable(i,l)>0))||i.id===ret?.issueId);
 const [draft,setDraft]=useState(()=>ret?{issueId:ret.issueId,date:ret.date,returnedBy:ret.returnedBy,remarks:ret.remarks,lines:ret.lines.map(l=>({...l,allocations:l.allocations.map(a=>alloc(a))}))}:{issueId:eligible.some(i=>i.id===issueId)?issueId!:'',date:storeToday,returnedBy:'',remarks:'',lines:linesFor(eligible.find(i=>i.id===issueId))});
 const [errors,setErrors]=useState<string[]>([]);
 const baseline=useRef(JSON.stringify(draft)),dirty=JSON.stringify(draft)!==baseline.current;
 useEffect(()=>{onDirty(dirty)},[dirty]);
 useEffect(()=>()=>onDirty(false),[]);
 const issue=store.issues.find(i=>i.id===draft.issueId);
 const setLine=(idx:number,patch:Partial<Line>)=>setDraft(d=>({...d,lines:d.lines.map((l,i)=>i===idx?{...l,...patch}:l)}));
 const setAlloc=(idx:number,k:number,patch:Partial<ReturnAllocation>)=>setDraft(d=>({...d,lines:d.lines.map((l,i)=>i!==idx?l:{...l,allocations:l.allocations.map(a=>a.key===k?{...a,...patch}:a)})}));
 // A single condition row follows the return quantity; split rows are entered manually.
 const setQty=(idx:number,qty:number)=>setDraft(d=>({...d,lines:d.lines.map((l,i)=>i!==idx?l:{...l,qty,allocations:l.allocations.length===1?[{...l.allocations[0],qty}]:l.allocations})}));
 function save(submit:boolean){
  const e:string[]=[];
  if(!issue)e.push('Select a confirmed original issue.');
  if(submit&&issue){
   if(!draft.date)e.push('Enter the return date.');else if(draft.date>storeToday)e.push('Return date cannot be in the future.');else if(draft.date<issue.date)e.push('Return date cannot be before the original issue date.');
   if(!draft.returnedBy.trim())e.push('Enter who returned the goods.');
   const used=draft.lines.filter(l=>l.qty>0);
   if(!used.length)e.push('Enter a return quantity for at least one item.');
   used.forEach(l=>{const name=itemOf(l.itemId)?.name??l.itemId,max=returnable(issue,l);if(l.qty>max)e.push(`${name}: return quantity exceeds the returnable balance (${max}).`);if(l.allocations.reduce((n,a)=>n+a.qty,0)!==l.qty)e.push(`${name}: condition quantities must total the return quantity.`);if(l.allocations.some(a=>a.qty>0&&!a.reason.trim()))e.push(`${name}: enter a return reason for each condition.`)});
  }
  setErrors(e);if(e.length)return;
  baseline.current=JSON.stringify(draft);onDirty(false);
  onSave({issueId:draft.issueId,date:draft.date,returnedBy:draft.returnedBy.trim(),remarks:draft.remarks.trim(),lines:draft.lines.map(l=>({...l,allocations:l.allocations.filter(a=>!submit||a.qty>0).map(({key,...a})=>a)}))},submit);
 }
 const condRows=draft.lines.flatMap((l,idx)=>l.qty>0?l.allocations.map((a,n)=>({l,idx,a,first:n===0})):[]);
 return <div className="cs-stack">
  <p className="cs-caption">{hospitalCaption}</p>
  <Space wrap><Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'returns'})}>Back to Issue Return</Button></Space>
  <Card className="cs-card">
   {errors.length>0&&<Alert className="cs-form-alert" type="error" showIcon title="Check the return details" description={<ul>{errors.map(e=><li key={e}>{e}</li>)}</ul>}/>}
   <div className="cs-form-grid cs-form-grid-3">
    <div className="cs-field"><label htmlFor="cs-irt-id">Return ID</label><Input id="cs-irt-id" readOnly value={ret?.id??'Assigned on save'}/></div>
    <div className="cs-field"><label htmlFor="cs-irt-issue">Original Issue *</label><Select showSearch optionFilterProp="label" id="cs-irt-issue" placeholder="Select confirmed issue" disabled={!!ret} value={draft.issueId||undefined} onChange={id=>setDraft(d=>({...d,issueId:id,lines:linesFor(store.issues.find(i=>i.id===id))}))} options={eligible.map(i=>({value:i.id,label:`${i.id} · ${i.department}`}))}/></div>
    <div className="cs-field"><label htmlFor="cs-irt-dept-input">Department</label><Input id="cs-irt-dept-input" readOnly value={issue?`${issue.department} · from issue`:'From issue'}/></div>
    <div className="cs-field"><label htmlFor="cs-irt-date">Return Date *</label><DatePicker inputReadOnly placement="bottomLeft" id="cs-irt-date" format="DD MMM YYYY" value={draft.date?dayjs(draft.date):null} disabledDate={d=>d.format('YYYY-MM-DD')>storeToday} onChange={d=>setDraft(x=>({...x,date:d?.format('YYYY-MM-DD')??''}))}/></div>
    <div className="cs-field"><label htmlFor="cs-irt-by">Returned By *</label><Input id="cs-irt-by" maxLength={80} placeholder="Department staff returning the goods" value={draft.returnedBy} onChange={e=>setDraft(d=>({...d,returnedBy:e.target.value}))}/></div>
    <div className="cs-field"><label htmlFor="cs-irt-recv">Received By</label><Input id="cs-irt-recv" readOnly value={`${ret?.receivedBy??userName} · logged-in user`}/></div>
   </div>
  </Card>
  <Card className="cs-card" title="Returned Items">
   <Table className="cs-table cs-edit-table" rowKey={l=>l.itemId+l.batch} dataSource={draft.lines} pagination={false} scroll={{x:900}} locale={{emptyText:'Select a confirmed issue to load issued items.'}} columns={[
    {title:'Item / Code',render:(_:unknown,l:Line)=><span className="cs-cell-stack"><span>{itemOf(l.itemId)?.name}</span><small>{l.itemId}</small></span>},
    {title:'Batch from Issue',render:(_:unknown,l:Line)=>l.batch||'Not batch-tracked'},
    {title:'Originally Issued',render:(_:unknown,l:Line)=>issue?issuedFor(issue,l.itemId,l.batch):0},
    {title:'Previously Returned',render:(_:unknown,l:Line)=>issue?returnedFor(store.returns,issue.id,l.itemId,l.batch,ret?.id):0},
    {title:'Returnable Qty',render:(_:unknown,l:Line)=>issue?returnable(issue,l):0},
    {title:'Return Qty *',width:120,render:(_:unknown,l:Line,idx:number)=><InputNumber aria-label="Return quantity" min={0} max={issue?returnable(issue,l):0} precision={0} value={l.qty} onChange={v=>setQty(idx,Number(v)||0)} style={{width:'100%'}}/>},
    {title:'Unit',render:(_:unknown,l:Line)=>unitOf(l.itemId)}
   ]}/>
  </Card>
  <Card className="cs-card" title="Condition and Return Reason">
   <Table className="cs-table cs-edit-table" rowKey={r=>r.a.key} dataSource={condRows} pagination={false} scroll={{x:1000}} locale={{emptyText:'Enter a return quantity to record its condition.'}} columns={[
    {title:'Item / Batch',render:(_:unknown,r:typeof condRows[number])=>`${r.l.itemId}${r.l.batch?' / '+r.l.batch:''}`},
    {title:'Condition *',width:140,render:(_:unknown,r:typeof condRows[number])=><Select showSearch optionFilterProp="label" aria-label="Returned condition" value={r.a.condition} onChange={(condition:Condition)=>setAlloc(r.idx,r.a.key,{condition})} options={conditions.map(value=>({value,label:value}))} style={{width:'100%'}}/>},
    {title:'Quantity',width:110,render:(_:unknown,r:typeof condRows[number])=><InputNumber aria-label="Condition quantity" min={0} max={r.l.qty} precision={0} value={r.a.qty} onChange={v=>setAlloc(r.idx,r.a.key,{qty:Number(v)||0})} style={{width:'100%'}}/>},
    {title:'Return Reason *',width:200,render:(_:unknown,r:typeof condRows[number])=><Input aria-label="Return reason" maxLength={80} placeholder="e.g. Unused supplies" value={r.a.reason} onChange={e=>setAlloc(r.idx,r.a.key,{reason:e.target.value})}/>},
    {title:'Remarks',width:240,render:(_:unknown,r:typeof condRows[number])=><Input aria-label="Condition remarks" maxLength={160} value={r.a.remarks} onChange={e=>setAlloc(r.idx,r.a.key,{remarks:e.target.value})}/>},
    {title:'Action',render:(_:unknown,r:typeof condRows[number])=>r.first?<Button type="link" size="small" disabled={r.l.allocations.length>=conditions.length||r.l.qty<2} onClick={()=>setLine(r.idx,{allocations:[...r.l.allocations,alloc({condition:conditions.find(c=>!r.l.allocations.some(a=>a.condition===c))})]})}>Split condition</Button>:<Button type="link" size="small" danger onClick={()=>setLine(r.idx,{allocations:r.l.allocations.filter(a=>a.key!==r.a.key)})}>Remove</Button>}
   ]}/>
   <p className="cs-caption cs-table-note">Condition choices: Good, Damaged, Expired. Split quantities by condition; allocations must total the return quantity.</p>
  </Card>
  <div className="cs-field"><label htmlFor="cs-irt-remarks">Remarks</label><Input id="cs-irt-remarks" maxLength={300} value={draft.remarks} onChange={e=>setDraft(d=>({...d,remarks:e.target.value}))}/></div>
  <Space wrap><Button onClick={()=>save(false)}>Save as Draft</Button><Button onClick={()=>go(ret?{view:'return-details',returnId:ret.id}:{view:'returns'})}>Cancel</Button><Button type="primary" onClick={()=>save(true)}>Submit for Verification</Button></Space>
  <p className="cs-caption">Submission sets Pending Verification and does not add usable stock. Damaged or expired goods remain segregated.</p>
 </div>
}
