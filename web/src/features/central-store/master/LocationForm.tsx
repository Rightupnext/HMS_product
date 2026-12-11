import {useEffect,useRef,useState} from 'react';
import {Alert,Button,Card,Input,Select,Space} from 'antd';
import {ArrowLeftOutlined} from '@ant-design/icons';
import type {StoreLocationRecord} from '../storeData';
import {locationTypes,locationUsed,type Dependents} from './masterData';
import type {LocationInput,MasterStore} from './useMasterStore';
import {masterCaption} from './ItemMasterList';
import type {StoreNav} from '../CentralStoreWorkspace';

const empty:LocationInput={name:'',type:'',description:'',building:'',floor:'',room:'',notes:'',parent:'',storage:'',restrictions:'',active:true};
const toInput=({id,createdBy,createdAt,updatedBy,updatedAt,...rest}:StoreLocationRecord):LocationInput=>rest;

export default function LocationForm({location,store,deps,go,jump,onDirty}:{location?:StoreLocationRecord;store:MasterStore;deps:Dependents;go:StoreNav;jump:StoreNav;onDirty:(dirty:boolean)=>void}){
 const [draft,setDraft]=useState<LocationInput>(()=>location?toInput(location):empty),[errors,setErrors]=useState<string[]>([]),[busy,setBusy]=useState(false);
 const baseline=useRef(JSON.stringify(draft)),dirty=JSON.stringify(draft)!==baseline.current;
 useEffect(()=>{onDirty(dirty)},[dirty]);
 useEffect(()=>()=>onDirty(false),[]);
 const set=(p:Partial<LocationInput>)=>setDraft(d=>({...d,...p}));
 const nameLocked=!!location&&locationUsed(location.id,location.name,deps);
 async function save(){setBusy(true);const r=await store.saveLocation(location?.id,draft,deps);setBusy(false);if(r.errors){setErrors(r.errors);return}baseline.current=JSON.stringify(draft);onDirty(false);jump({view:'location-details',locationId:r.id})}
 const field=(key:keyof LocationInput,label:string,placeholder:string,max=150)=><div className="cs-field"><label htmlFor={'cs-lf-'+key}>{label}</label><Input id={'cs-lf-'+key} maxLength={max} placeholder={placeholder} value={draft[key] as string} onChange={e=>set({[key]:e.target.value} as Partial<LocationInput>)}/></div>;
 return <div className="cs-stack">
  <p className="cs-caption">{masterCaption}</p>
  <Space wrap><Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'location-master'})}>Back to Location Master</Button></Space>
  <Card className="cs-card">
   {errors.length>0&&<Alert className="cs-form-alert" type="error" showIcon title="Check the location details" description={<ul>{errors.map(e=><li key={e}>{e}</li>)}</ul>}/>}
   <h3 className="cs-section-title cs-no-top">Location Information</h3>
   <div className="cs-form-grid cs-form-grid-3">
    <div className="cs-field"><label htmlFor="cs-lf-code">Location Code · read-only</label><Input id="cs-lf-code" readOnly value={location?.id??'Auto-generated on save'}/></div>
    <div className="cs-field"><label htmlFor="cs-lf-name">Location Name *{nameLocked?' · locked':''}</label><Input id="cs-lf-name" maxLength={100} readOnly={nameLocked} placeholder="Enter location name" value={draft.name} onChange={e=>set({name:e.target.value})}/></div>
    <div className="cs-field"><label htmlFor="cs-lf-type">Location Type *</label><Select showSearch optionFilterProp="label" id="cs-lf-type" placeholder="Select type" value={draft.type||undefined} onChange={type=>set({type})} options={locationTypes.map(value=>({value,label:value}))}/></div>
   </div>
   <p className="cs-caption cs-form-hint">Types: {locationTypes.slice(0,-1).join(', ')} or Other.</p>
   <div className="cs-form-row">{field('description','Description','Optional',300)}</div>
   <h3 className="cs-section-title">Physical Address</h3>
   <div className="cs-form-grid cs-form-grid-3">{field('building','Building / Block','Enter building or block',60)}{field('floor','Floor','Enter floor',30)}{field('room','Room / Area','Enter room or area',60)}</div>
   <div className="cs-form-row">{field('notes','Address / Location Notes','Optional',300)}</div>
   <h3 className="cs-section-title">Location Configuration</h3>
   <div className="cs-form-grid cs-form-grid-3">
    <div className="cs-field"><label htmlFor="cs-lf-parent">Parent Location · read-only</label><Input id="cs-lf-parent" readOnly value={draft.parent||'No hierarchy configured'}/></div>
    {field('storage','Storage Conditions','Optional',200)}{field('restrictions','Storage Restrictions','Optional',200)}
   </div>
   <div className="cs-field cs-form-row"><label htmlFor="cs-lf-status">Status *</label><Select showSearch optionFilterProp="label" id="cs-lf-status" value={draft.active?'Active':'Inactive'} onChange={v=>set({active:v==='Active'})} options={['Active','Inactive'].map(value=>({value,label:value}))}/></div>
   <p className="cs-caption cs-form-hint">Only active locations can be selected for new receipts and stock transactions. Physical stock stays linked to its existing location ID.</p>
   {location&&<p className="cs-caption cs-form-hint">Changing reference details does not move stock.{nameLocked?' The name is locked because stock or transactions reference it.':''} Deactivation requires clearance of remaining stock and prohibited open dependencies.</p>}
  </Card>
  <Space wrap><Button type="primary" loading={busy} onClick={save}>{location?'Save Changes':'Save'}</Button><Button onClick={()=>go(location?{view:'location-details',locationId:location.id}:{view:'location-master'})}>Cancel</Button></Space>
 </div>
}
