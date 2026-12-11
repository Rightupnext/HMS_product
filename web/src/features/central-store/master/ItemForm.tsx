import {useEffect,useRef,useState} from 'react';
import {Alert,Button,Card,Input,InputNumber,Select,Space} from 'antd';
import {ArrowLeftOutlined} from '@ant-design/icons';
import type {StoreItem} from '../storeData';
import {itemTypes,itemUsed,singularUnit,units,type Dependents} from './masterData';
import type {ItemInput,MasterStore} from './useMasterStore';
import {masterCaption} from './ItemMasterList';
import type {StoreNav} from '../CentralStoreWorkspace';

const empty:ItemInput={name:'',category:'',type:'',manufacturer:'',description:'',unit:'',minimum:0,reorder:0,batchTracked:false,expiryTracked:false,storage:'',hsn:'',purchaseUnit:'',active:true,remarks:''};
const toInput=(i:StoreItem):ItemInput=>({name:i.name,category:i.category,type:i.type??'',manufacturer:i.manufacturer??'',description:i.description??'',unit:i.unit,minimum:i.minimum,reorder:i.reorder,batchTracked:i.batchTracked,expiryTracked:i.expiryTracked??i.batchTracked,storage:i.storage??'',hsn:i.hsn??'',purchaseUnit:i.purchaseUnit??'',active:i.active!==false,remarks:i.remarks??''});
const yesNoOptions=[{value:'yes',label:'Yes'},{value:'no',label:'No'}];

export default function ItemForm({item,store,deps,go,jump,onDirty}:{item?:StoreItem;store:MasterStore;deps:Dependents;go:StoreNav;jump:StoreNav;onDirty:(dirty:boolean)=>void}){
 const [draft,setDraft]=useState<ItemInput>(()=>item?toInput(item):empty),[errors,setErrors]=useState<string[]>([]),[busy,setBusy]=useState(false);
 const baseline=useRef(JSON.stringify(draft)),dirty=JSON.stringify(draft)!==baseline.current;
 useEffect(()=>{onDirty(dirty)},[dirty]);
 useEffect(()=>()=>onDirty(false),[]);
 const set=(p:Partial<ItemInput>)=>setDraft(d=>({...d,...p}));
 const locked=!!item&&itemUsed(item.id,deps);
 const activeCategories=store.categories.filter(c=>c.active||c.name===item?.category);
 async function save(){
  setBusy(true);const r=await store.saveItem(item?.id,draft,deps);setBusy(false);
  if(r.errors){setErrors(r.errors);return}
  baseline.current=JSON.stringify(draft);onDirty(false);jump({view:'item-details',itemId:r.id});
 }
 const back=()=>go(item?{view:'item-details',itemId:item.id}:{view:'item-master'});
 return <div className="cs-stack">
  <p className="cs-caption">{masterCaption}</p>
  <Space wrap><Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'item-master'})}>Back to Item Master</Button></Space>
  <Card className="cs-card">
   {errors.length>0&&<Alert className="cs-form-alert" type="error" showIcon title="Check the item details" description={<ul>{errors.map(e=><li key={e}>{e}</li>)}</ul>}/>}
   <h3 className="cs-section-title cs-no-top">Basic Information</h3>
   <div className="cs-form-grid cs-form-grid-3">
    <div className="cs-field"><label htmlFor="cs-it-code">Item Code · read-only</label><Input id="cs-it-code" readOnly value={item?.id??'Auto-generated on save'}/></div>
    <div className="cs-field"><label htmlFor="cs-it-name">Item Name *</label><Input id="cs-it-name" maxLength={150} placeholder="Enter item name" value={draft.name} onChange={e=>set({name:e.target.value})}/></div>
    <div className="cs-field"><label htmlFor="cs-it-cat">Item Category *</label><Select showSearch optionFilterProp="label" id="cs-it-cat" placeholder="Select active category" value={draft.category||undefined} onChange={category=>set({category})} options={activeCategories.map(c=>({value:c.name,label:c.active?c.name:`${c.name} (inactive)`}))}/></div>
   </div>
   <div className="cs-form-grid cs-form-grid-2">
    <div className="cs-field"><label htmlFor="cs-it-type">Item Type *</label><Select showSearch optionFilterProp="label" id="cs-it-type" placeholder="Select type" value={draft.type||undefined} onChange={type=>set({type})} options={itemTypes.map(value=>({value,label:value}))}/></div>
    <div className="cs-field"><label htmlFor="cs-it-mfr">Manufacturer / Brand</label><Input id="cs-it-mfr" maxLength={150} placeholder="Optional" value={draft.manufacturer} onChange={e=>set({manufacturer:e.target.value})}/></div>
   </div>
   <p className="cs-caption cs-form-hint">Types: {itemTypes.join(', ').replace(/, Other$/,' or Other')}.</p>
   <div className="cs-field cs-form-row"><label htmlFor="cs-it-desc">Item Description</label><Input id="cs-it-desc" maxLength={300} placeholder="Enter a short description" value={draft.description} onChange={e=>set({description:e.target.value})}/></div>
   <h3 className="cs-section-title">Inventory Configuration</h3>
   <div className="cs-form-grid cs-form-grid-3">
    <div className="cs-field"><label htmlFor="cs-it-unit">Unit of Measurement {locked?'· read-only':'*'}</label>{locked?<Input id="cs-it-unit" readOnly value={singularUnit(draft.unit)}/>:<Select showSearch optionFilterProp="label" id="cs-it-unit" placeholder="Select configured unit" value={draft.unit||undefined} onChange={unit=>set({unit})} options={units.map(([s,p])=>({value:p,label:s}))}/>}</div>
    <div className="cs-field"><label htmlFor="cs-it-min">Minimum Stock Level *</label><InputNumber id="cs-it-min" min={0} precision={0} value={draft.minimum} onChange={v=>set({minimum:Number(v)||0})} style={{width:'100%'}}/></div>
    <div className="cs-field"><label htmlFor="cs-it-reorder">Reorder Level</label><InputNumber id="cs-it-reorder" min={0} precision={0} placeholder="Not configured" value={draft.reorder||null} onChange={v=>set({reorder:Number(v)||0})} style={{width:'100%'}}/></div>
    <div className="cs-field"><label htmlFor="cs-it-batch">Batch Tracking {locked?'· read-only':'*'}</label>{locked?<Input id="cs-it-batch" readOnly value={draft.batchTracked?'Yes':'No'}/>:<Select showSearch optionFilterProp="label" id="cs-it-batch" value={draft.batchTracked?'yes':'no'} onChange={v=>set({batchTracked:v==='yes',expiryTracked:v==='yes'?draft.expiryTracked:false})} options={yesNoOptions}/>}</div>
    <div className="cs-field"><label htmlFor="cs-it-expiry">Expiry Tracking {locked?'· read-only':'*'}</label>{locked?<Input id="cs-it-expiry" readOnly value={draft.expiryTracked?'Yes':'No'}/>:<Select showSearch optionFilterProp="label" id="cs-it-expiry" value={draft.expiryTracked?'yes':'no'} onChange={v=>set({expiryTracked:v==='yes'})} options={yesNoOptions}/>}</div>
    <div className="cs-field"><label htmlFor="cs-it-storage">Preferred Storage Conditions</label><Input id="cs-it-storage" maxLength={200} placeholder={item?'Not recorded':'Optional'} value={draft.storage} onChange={e=>set({storage:e.target.value})}/></div>
   </div>
   <p className="cs-caption cs-form-hint">Use configured units such as Box, Piece, Pack, Bottle, Pair or Ream. Tracking settings control future records; they never add stock.</p>
   <h3 className="cs-section-title">Additional Information</h3>
   <div className="cs-form-grid cs-form-grid-3">
    <div className="cs-field"><label htmlFor="cs-it-hsn">HSN / Tax Code</label><Input id="cs-it-hsn" maxLength={20} placeholder={item?'Not recorded':'Optional · if required'} value={draft.hsn} onChange={e=>set({hsn:e.target.value})}/></div>
    <div className="cs-field"><label htmlFor="cs-it-pu">Default Purchase Unit</label><Select showSearch optionFilterProp="label" id="cs-it-pu" value={draft.purchaseUnit} onChange={purchaseUnit=>set({purchaseUnit})} options={[{value:'',label:'Not set'},...units.map(([s])=>({value:s,label:s}))]}/></div>
    <div className="cs-field"><label htmlFor="cs-it-status">Status *</label><Select showSearch optionFilterProp="label" id="cs-it-status" value={draft.active?'Active':'Inactive'} onChange={v=>set({active:v==='Active'})} options={['Active','Inactive'].map(value=>({value,label:value}))}/></div>
   </div>
   <div className="cs-field cs-form-row"><label htmlFor="cs-it-remarks">Remarks</label><Input id="cs-it-remarks" maxLength={300} placeholder="Optional" value={draft.remarks} onChange={e=>set({remarks:e.target.value})}/></div>
  </Card>
  <Space wrap><Button type="primary" loading={busy} onClick={save}>{item?'Save Changes':'Save'}</Button><Button onClick={back}>Cancel</Button></Space>
  <p className="cs-caption">{item?(locked?'Units and tracking are locked for this used item. Changing them requires an authorized controlled process. Status changes require dependency checks and confirmation.':'This item has no stock history yet, so unit and tracking settings can still be changed. Status changes require dependency checks.'):'Item codes must be unique. Saving a new item does not create inventory.'}</p>
 </div>
}
