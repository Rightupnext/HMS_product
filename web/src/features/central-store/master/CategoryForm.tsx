import {useEffect,useRef,useState} from 'react';
import {Alert,Button,Card,Input,Select,Space} from 'antd';
import {ArrowLeftOutlined} from '@ant-design/icons';
import type {StoreCategory} from '../storeData';
import type {CategoryInput,MasterStore} from './useMasterStore';
import {masterCaption} from './ItemMasterList';
import type {StoreNav} from '../CentralStoreWorkspace';

export default function CategoryForm({category,store,go,jump,onDirty}:{category?:StoreCategory;store:MasterStore;go:StoreNav;jump:StoreNav;onDirty:(dirty:boolean)=>void}){
 const [draft,setDraft]=useState<CategoryInput>(()=>category?{name:category.name,description:category.description,active:category.active}:{name:'',description:'',active:true});
 const [errors,setErrors]=useState<string[]>([]),[busy,setBusy]=useState(false);
 const baseline=useRef(JSON.stringify(draft)),dirty=JSON.stringify(draft)!==baseline.current;
 useEffect(()=>{onDirty(dirty)},[dirty]);
 useEffect(()=>()=>onDirty(false),[]);
 const set=(p:Partial<CategoryInput>)=>setDraft(d=>({...d,...p}));
 async function save(){setBusy(true);const r=await store.saveCategory(category?.id,draft);setBusy(false);if(r.errors){setErrors(r.errors);return}baseline.current=JSON.stringify(draft);onDirty(false);jump({view:'category-details',categoryId:r.id})}
 return <div className="cs-stack">
  <p className="cs-caption">{masterCaption}</p>
  <Space wrap><Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'category-master'})}>Back to Category Master</Button></Space>
  <Card className="cs-card">
   {errors.length>0&&<Alert className="cs-form-alert" type="error" showIcon title="Check the category details" description={<ul>{errors.map(e=><li key={e}>{e}</li>)}</ul>}/>}
   <h3 className="cs-section-title cs-no-top">Category Information</h3>
   <div className="cs-form-grid cs-form-grid-2 cs-no-top">
    <div className="cs-field"><label htmlFor="cs-ct-code">Category Code · read-only</label><Input id="cs-ct-code" readOnly value={category?.id??'Auto-generated on save'}/></div>
    <div className="cs-field"><label htmlFor="cs-ct-name">Category Name *</label><Input id="cs-ct-name" maxLength={60} placeholder="Enter category name" value={draft.name} onChange={e=>set({name:e.target.value})}/></div>
   </div>
   <div className="cs-field cs-form-row"><label htmlFor="cs-ct-desc">Description</label><Input id="cs-ct-desc" maxLength={300} placeholder="Describe the items grouped under this category" value={draft.description} onChange={e=>set({description:e.target.value})}/></div>
   <div className="cs-field cs-form-row"><label htmlFor="cs-ct-status">Status *</label><Select showSearch optionFilterProp="label" id="cs-ct-status" value={draft.active?'Active':'Inactive'} onChange={v=>set({active:v==='Active'})} options={['Active','Inactive'].map(value=>({value,label:value}))}/></div>
   <p className="cs-caption cs-form-hint">Codes must be unique. Only active categories can be selected when creating a new item.</p>
   {category&&<p className="cs-caption cs-form-hint">Saving must retain linked item IDs. Do not overwrite historical transaction descriptions. Deactivation requires a separate dependency check.</p>}
  </Card>
  <Space wrap><Button type="primary" loading={busy} onClick={save}>{category?'Save Changes':'Save'}</Button><Button onClick={()=>go(category?{view:'category-details',categoryId:category.id}:{view:'category-master'})}>Cancel</Button></Space>
 </div>
}
