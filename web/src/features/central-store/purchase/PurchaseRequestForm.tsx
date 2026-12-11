import {useEffect,useRef,useState} from 'react';
import {Alert,Button,Card,DatePicker,Input,InputNumber,Select,Space,Table} from 'antd';
import {ArrowLeftOutlined,PlusOutlined} from '@ant-design/icons';
import dayjs from 'dayjs';
import {isActiveItem,fmtDate,saleable,stockStatus,storeItems,storeToday} from '../storeData';
import {itemOf,money,priorities,prSources,prTotal,unitOf,type PrLine,type PurchaseRequest} from './purchaseData';
import type {PrInput} from './usePurchaseStore';
import type {StoreNav} from '../CentralStoreWorkspace';

type Row=PrLine&{key:number};
type Draft=Omit<PrInput,'items'>&{items:Row[]};
let rowKey=0;
const row=(itemId='',remarks=''):Row=>({key:++rowKey,itemId,requested:0,remarks});

export default function PurchaseRequestForm({pr,prefillItemIds,userName,go,onSave,onDirty}:{pr?:PurchaseRequest;prefillItemIds?:string[];userName:string;go:StoreNav;onSave:(data:PrInput,submit:boolean)=>void;onDirty:(dirty:boolean)=>void}){
 const [draft,setDraft]=useState<Draft>(()=>pr?{requiredBy:pr.requiredBy,priority:pr.priority,source:pr.source,remarks:pr.remarks,items:pr.items.map(l=>({...l,key:++rowKey}))}:prefillItemIds?.length?{requiredBy:'',priority:'Urgent',source:'Low Stock',remarks:'',items:prefillItemIds.map(id=>row(id,'Replenishment'))}:{requiredBy:'',priority:'Normal',source:'Manual Request',remarks:'',items:[row()]});
 const [errors,setErrors]=useState<string[]>([]);
 const baseline=useRef(JSON.stringify(draft)),dirty=JSON.stringify(draft)!==baseline.current;
 useEffect(()=>{onDirty(dirty)},[dirty]);
 useEffect(()=>()=>onDirty(false),[]);
 const set=(patch:Partial<Draft>)=>setDraft(d=>({...d,...patch}));
 const setRow=(key:number,patch:Partial<PrLine>)=>setDraft(d=>({...d,items:d.items.map(l=>l.key===key?{...l,...patch}:l)}));
 const lines=draft.items.filter(l=>l.itemId),cost=prTotal(lines),used=new Set(draft.items.map(l=>l.itemId));
 function save(submit:boolean){
  const e:string[]=[];
  if(!draft.requiredBy)e.push('Select the required-by date.');else if(draft.requiredBy<storeToday)e.push('Required-by date cannot be before the request date.');
  if(!lines.length)e.push('Add at least one requested item.');
  if(lines.some(l=>!l.requested||l.requested<=0))e.push('Enter a requested quantity greater than zero for each item.');
  if(new Set(lines.map(l=>l.itemId)).size!==lines.length)e.push('Each item can be added only once.');
  setErrors(e);if(e.length)return;
  baseline.current=JSON.stringify(draft);onDirty(false);
  onSave({...draft,remarks:draft.remarks.trim(),items:lines.map(({key,...l})=>l)},submit);
 }
 const back=()=>go(pr?{view:'pr-details',prId:pr.id}:{view:'purchase-requests'});
 return <div className="cs-stack">
  <Space wrap><Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'purchase-requests'})}>Back to Purchase Requests</Button></Space>
  <Card className="cs-card" title="Request Information">
   {errors.length>0&&<Alert className="cs-form-alert" type="error" showIcon title="Check the request details" description={<ul>{errors.map(e=><li key={e}>{e}</li>)}</ul>}/>}
   <div className="cs-form-grid cs-form-grid-3">
    <div className="cs-field"><label htmlFor="cs-pr-id">Request ID</label><Input id="cs-pr-id" readOnly value={pr?.id??'Automatically assigned on save'}/></div>
    <div className="cs-field"><label htmlFor="cs-pr-date">Request Date</label><Input id="cs-pr-date" readOnly value={fmtDate(pr?.date??storeToday)}/></div>
    <div className="cs-field"><label htmlFor="cs-pr-by">Requested By</label><Input id="cs-pr-by" readOnly value={pr?.requestedBy??`${userName} · Logged in`}/></div>
    <div className="cs-field"><label htmlFor="cs-pr-required">Required By Date *</label><DatePicker inputReadOnly placement="bottomLeft" id="cs-pr-required" format="DD MMM YYYY" value={draft.requiredBy?dayjs(draft.requiredBy):null} disabledDate={d=>d.format('YYYY-MM-DD')<storeToday} onChange={d=>set({requiredBy:d?.format('YYYY-MM-DD')??''})}/></div>
    <div className="cs-field"><label htmlFor="cs-pr-priority">Priority *</label><Select showSearch optionFilterProp="label" id="cs-pr-priority" value={draft.priority} onChange={priority=>set({priority})} options={priorities.map(value=>({value,label:value}))}/></div>
    <div className="cs-field"><label htmlFor="cs-pr-source">Request Source *</label><Select showSearch optionFilterProp="label" id="cs-pr-source" value={draft.source} onChange={source=>set({source})} options={prSources.map(value=>({value,label:value}))}/></div>
   </div>
   <p className="cs-caption cs-form-hint">Request Source: Low Stock, Department Requirement or Manual Request. Existing item and department records are reused.</p>
   <div className="cs-field cs-form-row"><label htmlFor="cs-pr-remarks">Reason / Remarks</label><Input id="cs-pr-remarks" maxLength={300} placeholder="Reason for this request" value={draft.remarks} onChange={e=>set({remarks:e.target.value})}/></div>
  </Card>
  <Card className="cs-card" title="Requested Items" extra={<Button icon={<PlusOutlined aria-hidden="true"/>} onClick={()=>set({items:[...draft.items,row()]})}>Add Item</Button>}>
   <Table className="cs-table cs-edit-table" rowKey="key" dataSource={draft.items} pagination={false} scroll={{x:1180}} locale={{emptyText:'No items added. Choose Add Item to request stock.'}} columns={[
    {title:'Item / Code',width:240,render:(_:unknown,l:Row)=><Select optionFilterProp="label" aria-label="Item or code" showSearch={{optionFilterProp:'label'}} placeholder="Search inventory" value={l.itemId||undefined} onChange={itemId=>setRow(l.key,{itemId})} options={storeItems.filter(isActiveItem).map(i=>({value:i.id,label:`${i.name} · ${i.id} · ${stockStatus(i)}`,disabled:used.has(i.id)&&i.id!==l.itemId}))} style={{width:'100%'}}/>},
    {title:'Category',render:(_:unknown,l:Row)=>itemOf(l.itemId)?.category??'—'},
    {title:'Available Stock',render:(_:unknown,l:Row)=>{const i=itemOf(l.itemId);return i?`${saleable(i)} ${unitOf(i.id)}`:'—'}},
    {title:'Minimum Stock',render:(_:unknown,l:Row)=>{const i=itemOf(l.itemId);return i?`${i.minimum} ${unitOf(i.id)}`:'—'}},
    {title:'Reorder Level',render:(_:unknown,l:Row)=>{const i=itemOf(l.itemId);return i?`${i.reorder} ${unitOf(i.id)}`:'—'}},
    {title:'Requested Qty *',width:120,render:(_:unknown,l:Row)=><InputNumber aria-label="Requested quantity" min={1} precision={0} value={l.requested||null} onChange={v=>setRow(l.key,{requested:Number(v)||0})} style={{width:'100%'}}/>},
    {title:'Unit',render:(_:unknown,l:Row)=>itemOf(l.itemId)?.unit??'—'},
    {title:'Est. Unit Cost',width:140,render:(_:unknown,l:Row)=><InputNumber aria-label="Estimated unit cost" min={0} precision={2} prefix="₹" placeholder="Optional" value={l.unitCost??null} onChange={v=>setRow(l.key,{unitCost:v==null?undefined:Number(v)})} style={{width:'100%'}}/>},
    {title:'Remarks / Action',width:200,render:(_:unknown,l:Row)=><div className="cs-cell-stack"><Input aria-label="Item remarks" maxLength={120} placeholder="Remarks" value={l.remarks} onChange={e=>setRow(l.key,{remarks:e.target.value})}/><Button type="link" danger size="small" className="cs-inline-link" onClick={()=>set({items:draft.items.filter(x=>x.key!==l.key)})}>Remove</Button></div>}
   ]}/>
   <p className="cs-caption cs-table-note">Estimated item cost: {money(cost.total)}{cost.unknown?' + items with cost Not available':''} · Excludes unconfirmed discounts or tax. Unknown costs remain Not available.</p>
  </Card>
  <Space wrap><Button onClick={()=>save(false)}>Save as Draft</Button><Button type="primary" onClick={()=>save(true)}>Submit Request</Button><Button onClick={back}>Cancel</Button></Space>
  <p className="cs-caption">Drafts may be saved repeatedly and do not change stock. Submit Request → Submitted; further edits follow existing permissions.</p>
 </div>
}
