import {useEffect,useRef,useState} from 'react';
import {Alert,Button,Card,DatePicker,Input,InputNumber,Select,Space,Upload} from 'antd';
import {ArrowLeftOutlined,PaperClipOutlined} from '@ant-design/icons';
import dayjs from 'dayjs';
import {isActiveItem,fmtDate,itemBatches,storeItems,storeLocations,storeToday} from '../storeData';
import {adjReasons,adjType,currentStock,difference,itemOf,signed,unitOf,type AdjReason,type Adjustment} from './adjData';
import {hospitalCaption} from './txUi';
import type {AdjInput} from './useAdjustmentStore';
import type {StoreNav} from '../CentralStoreWorkspace';

type Draft={date:string;location:string;itemId:string;batch:string;physical?:number;reason?:AdjReason;remarks:string;evidence?:string};

export default function StockAdjustmentForm({adj,itemId,userName,go,onSave,onDirty}:{adj?:Adjustment;itemId?:string;userName:string;go:StoreNav;onSave:(data:AdjInput,submit:boolean)=>void;onDirty:(dirty:boolean)=>void}){
 const [draft,setDraft]=useState<Draft>(()=>adj?{date:adj.date,location:adj.location,itemId:adj.itemId,batch:adj.batch,physical:adj.physical,reason:adj.reason,remarks:adj.remarks,evidence:adj.evidence}:{date:storeToday,location:storeLocations[0],itemId:itemId??'',batch:'',remarks:''});
 const [errors,setErrors]=useState<string[]>([]);
 const baseline=useRef(JSON.stringify(draft)),dirty=JSON.stringify(draft)!==baseline.current;
 useEffect(()=>{onDirty(dirty)},[dirty]);
 useEffect(()=>()=>onDirty(false),[]);
 const set=(patch:Partial<Draft>)=>setDraft(d=>({...d,...patch}));
 const item=itemOf(draft.itemId),unit=unitOf(draft.itemId);
 // Drafts have no stock effect, so the snapshot is re-read until the adjustment is submitted.
 const system=item&&(!item.batchTracked||draft.batch)?currentStock(draft.itemId,draft.batch):undefined;
 const calc=system!=null&&draft.physical!=null?{physical:draft.physical,systemStock:system}:undefined;
 function save(submit:boolean){
  const e:string[]=[];
  if(!item)e.push('Select the item to adjust.');
  if(item?.batchTracked&&!draft.batch)e.push('Select the batch that was counted.');
  if(!draft.date)e.push('Enter the adjustment date.');else if(draft.date>storeToday)e.push('Adjustment date cannot be in the future.');
  if(submit){
   if(draft.physical==null)e.push('Enter the physical count.');
   else if(calc&&difference(calc)===0)e.push('Physical count matches system stock; no adjustment is required.');
   if(!draft.reason)e.push('Select the adjustment reason.');
   if(!draft.remarks.trim())e.push('Enter detailed remarks for the reviewer.');
  }
  setErrors(e);if(e.length)return;
  baseline.current=JSON.stringify(draft);onDirty(false);
  onSave({date:draft.date,location:draft.location,itemId:draft.itemId,batch:draft.batch,systemStock:system??0,physical:draft.physical??system??0,reason:draft.reason??'Other',remarks:draft.remarks.trim(),evidence:draft.evidence},submit);
 }
 return <div className="cs-stack">
  <p className="cs-caption">{hospitalCaption}</p>
  <Space wrap><Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'adjustment'})}>Back to Stock Adjustment</Button></Space>
  <Card className="cs-card">
   {errors.length>0&&<Alert className="cs-form-alert" type="error" showIcon title="Check the adjustment details" description={<ul>{errors.map(e=><li key={e}>{e}</li>)}</ul>}/>}
   <div className="cs-form-grid cs-form-grid-3">
    <div className="cs-field"><label htmlFor="cs-adj-id">Adjustment ID</label><Input id="cs-adj-id" readOnly value={adj?.id??'Assigned on save'}/></div>
    <div className="cs-field"><label htmlFor="cs-adj-date">Adjustment Date *</label><DatePicker inputReadOnly placement="bottomLeft" id="cs-adj-date" format="DD MMM YYYY" value={draft.date?dayjs(draft.date):null} disabledDate={d=>d.format('YYYY-MM-DD')>storeToday} onChange={d=>set({date:d?.format('YYYY-MM-DD')??''})}/></div>
    <div className="cs-field"><label htmlFor="cs-adj-loc">Store Location *</label><Select showSearch optionFilterProp="label" id="cs-adj-loc" value={draft.location} onChange={location=>set({location})} options={storeLocations.map(value=>({value,label:value}))}/></div>
    <div className="cs-field"><label htmlFor="cs-adj-item">Item Name / Code *</label><Select optionFilterProp="label" id="cs-adj-item" showSearch={{optionFilterProp:'label'}} placeholder="Select item" value={draft.itemId||undefined} onChange={id=>set({itemId:id,batch:''})} options={storeItems.filter(isActiveItem).map(i=>({value:i.id,label:`${i.name} / ${i.id}`}))}/></div>
    <div className="cs-field"><label htmlFor="cs-adj-batch">Batch Number</label>{item?.batchTracked?<Select showSearch optionFilterProp="label" id="cs-adj-batch" placeholder="Select counted batch" value={draft.batch||undefined} onChange={batch=>set({batch})} options={itemBatches(item.id).map(b=>({value:b.id,label:`${b.id} · ${b.available} ${unit} · exp ${fmtDate(b.expiry)}`}))}/>:<Input id="cs-adj-batch" readOnly value={item?'Not applicable · item not batch-tracked':'Select an item first'}/>}</div>
    <div className="cs-field"><label htmlFor="cs-adj-system">Current System Stock</label><Input id="cs-adj-system" readOnly value={system!=null?`${system} ${unit} · read-only snapshot`:'Select item and batch'}/></div>
    <div className="cs-field"><label htmlFor="cs-adj-physical">Physical Count *</label><InputNumber id="cs-adj-physical" min={0} precision={0} value={draft.physical??null} onChange={v=>set({physical:v==null?undefined:Number(v)})} suffix={unit} style={{width:'100%'}}/></div>
    <div className="cs-field"><label htmlFor="cs-adj-diff">Difference · calculated</label><Input id="cs-adj-diff" readOnly value={calc?`${signed(difference(calc))} ${unit}`:'—'}/></div>
    <div className="cs-field"><label htmlFor="cs-adj-type-calc">Adjustment Type · calculated</label><Input id="cs-adj-type-calc" readOnly value={calc?adjType(calc):'—'}/></div>
   </div>
   <p className="cs-caption cs-form-hint">Difference = physical count − current system stock. Recheck the recorded balance before posting; never overwrite intervening stock movements.</p>
   <div className="cs-field cs-form-row"><label htmlFor="cs-adj-reason-input">Reason *</label><Select showSearch optionFilterProp="label" id="cs-adj-reason-input" placeholder="Select reason" value={draft.reason} onChange={reason=>set({reason})} options={adjReasons.map(value=>({value,label:value}))}/></div>
   <p className="cs-caption cs-form-hint">Reasons: {adjReasons.join(' · ')}.</p>
   <div className="cs-form-grid cs-form-grid-2">
    <div className="cs-field"><label htmlFor="cs-adj-remarks">Detailed Remarks *</label><Input id="cs-adj-remarks" maxLength={300} value={draft.remarks} onChange={e=>set({remarks:e.target.value})}/></div>
    <div className="cs-field"><label>Supporting Evidence</label><div className="cs-upload"><Upload accept=".pdf,.png,.jpg,.jpeg" maxCount={1} showUploadList={false} beforeUpload={f=>{set({evidence:f.name});return false}}><Button icon={<PaperClipOutlined aria-hidden="true"/>}>Choose file</Button></Upload><span className="cs-caption">{draft.evidence||'Count sheet attachment if supported'}</span></div></div>
    <div className="cs-field"><label htmlFor="cs-adj-req">Requested By</label><Input id="cs-adj-req" readOnly value={`${adj?.requestedBy??userName} · logged-in user`}/></div>
    <div className="cs-field"><label htmlFor="cs-adj-appr">Approved By</label><Input id="cs-adj-appr" readOnly value="Not yet approved · assigned through approval workflow"/></div>
   </div>
  </Card>
  <Space wrap><Button onClick={()=>save(false)}>Save as Draft</Button><Button onClick={()=>go(adj?{view:'adjustment-details',adjustmentId:adj.id}:{view:'adjustment'})}>Cancel</Button><Button type="primary" onClick={()=>save(true)}>Submit for Approval</Button></Space>
  <p className="cs-caption">Draft and submission do not change inventory. Only an approved, posted adjustment updates the ledger once.</p>
 </div>
}
