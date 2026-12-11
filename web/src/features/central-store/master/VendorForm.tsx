import {useEffect,useRef,useState} from 'react';
import {Alert,Button,Card,Input,Select,Space} from 'antd';
import {ArrowLeftOutlined} from '@ant-design/icons';
import type {StoreVendor} from '../storeData';
import {countries,indianStates,paymentTermOptions,vendorTypes,vendorUsed,type Dependents} from './masterData';
import type {MasterStore,VendorInput} from './useMasterStore';
import {masterCaption} from './ItemMasterList';
import type {StoreNav} from '../CentralStoreWorkspace';

const empty:VendorInput={name:'',type:'',description:'',contact:'',phone:'',altPhone:'',email:'',website:'',address1:'',address2:'',city:'',state:'',postal:'',country:'India',gstin:'',pan:'',paymentTerms:'Not configured',remarks:'',active:true};
const toInput=({id,createdBy,createdAt,updatedBy,updatedAt,...rest}:StoreVendor):VendorInput=>rest;

export default function VendorForm({vendor,store,deps,go,jump,onDirty}:{vendor?:StoreVendor;store:MasterStore;deps:Dependents;go:StoreNav;jump:StoreNav;onDirty:(dirty:boolean)=>void}){
 const [draft,setDraft]=useState<VendorInput>(()=>vendor?toInput(vendor):empty),[errors,setErrors]=useState<string[]>([]),[busy,setBusy]=useState(false);
 const baseline=useRef(JSON.stringify(draft)),dirty=JSON.stringify(draft)!==baseline.current;
 useEffect(()=>{onDirty(dirty)},[dirty]);
 useEffect(()=>()=>onDirty(false),[]);
 const set=(p:Partial<VendorInput>)=>setDraft(d=>({...d,...p}));
 const nameLocked=!!vendor&&vendorUsed(vendor.name,deps);
 const usedBy=vendor?[...deps.pos.filter(p=>p.vendor===vendor.name).map(p=>p.id),...deps.grns.filter(g=>g.vendor===vendor.name).map(g=>g.id)]:[];
 async function save(){setBusy(true);const r=await store.saveVendor(vendor?.id,draft,deps);setBusy(false);if(r.errors){setErrors(r.errors);return}baseline.current=JSON.stringify(draft);onDirty(false);jump({view:'vendor-details',vendorId:r.id})}
 const field=(key:keyof VendorInput,label:string,placeholder='Optional',max=150)=><div className="cs-field"><label htmlFor={'cs-vf-'+key}>{label}</label><Input id={'cs-vf-'+key} maxLength={max} placeholder={placeholder} value={draft[key] as string} onChange={e=>set({[key]:e.target.value} as Partial<VendorInput>)}/></div>;
 return <div className="cs-stack">
  <p className="cs-caption">{masterCaption}</p>
  <Space wrap><Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'supplier-master'})}>Back to Vendor Master</Button></Space>
  <Card className="cs-card">
   {errors.length>0&&<Alert className="cs-form-alert" type="error" showIcon title="Check the vendor details" description={<ul>{errors.map(e=><li key={e}>{e}</li>)}</ul>}/>}
   <h3 className="cs-section-title cs-no-top">Vendor Information</h3>
   <div className="cs-form-grid cs-form-grid-3">
    <div className="cs-field"><label htmlFor="cs-vf-code">Vendor Code · read-only</label><Input id="cs-vf-code" readOnly value={vendor?.id??'Auto-generated on save'}/></div>
    <div className="cs-field"><label htmlFor="cs-vf-name">Vendor Name *{nameLocked?' · locked':''}</label><Input id="cs-vf-name" maxLength={150} readOnly={nameLocked} placeholder="Enter vendor name" value={draft.name} onChange={e=>set({name:e.target.value})}/></div>
    <div className="cs-field"><label htmlFor="cs-vf-type">Vendor Type</label><Select showSearch optionFilterProp="label" id="cs-vf-type" placeholder="Select type" allowClear value={draft.type||undefined} onChange={v=>set({type:v??''})} options={vendorTypes.map(value=>({value,label:value}))}/></div>
   </div>
   <p className="cs-caption cs-form-hint">Types: {vendorTypes.slice(0,-1).join(', ')} or Other.</p>
   <div className="cs-form-row">{field('description','Vendor Description','Optional',300)}</div>
   <h3 className="cs-section-title">Contact Information</h3>
   <div className="cs-form-grid cs-form-grid-3">{field('contact','Contact Person')}{field('phone','Phone Number','Enter phone number',15)}{field('altPhone','Alternate Phone Number','Optional',15)}</div>
   <div className="cs-form-grid cs-form-grid-2">{field('email','Email Address','Enter email address',150)}{field('website','Website','Optional',150)}</div>
   <h3 className="cs-section-title">Address Information</h3>
   <div className="cs-form-grid cs-form-grid-2 cs-no-top">{field('address1','Address Line 1','Enter address',200)}{field('address2','Address Line 2','Optional',200)}</div>
   <div className="cs-form-grid cs-form-row">
    {field('city','City','Enter city',80)}
    <div className="cs-field"><label htmlFor="cs-vf-state">State</label><Select showSearch optionFilterProp="label" id="cs-vf-state" placeholder="Select state" allowClear value={draft.state||undefined} onChange={v=>set({state:v??''})} options={indianStates.map(value=>({value,label:value}))}/></div>
    {field('postal','Postal Code','Enter postal code',10)}
    <div className="cs-field"><label htmlFor="cs-vf-country">Country</label><Select showSearch optionFilterProp="label" id="cs-vf-country" value={draft.country} onChange={country=>set({country})} options={countries.map(value=>({value,label:value}))}/></div>
   </div>
   <h3 className="cs-section-title">Business and Payment Information</h3>
   <div className="cs-form-grid cs-form-grid-3">
    {field('gstin','GSTIN / Tax Registration','Enter identifier if applicable',15)}
    {field('pan','PAN','Enter PAN if required',10)}
    <div className="cs-field"><label htmlFor="cs-vf-terms">Payment Terms</label><Select showSearch optionFilterProp="label" id="cs-vf-terms" value={draft.paymentTerms} onChange={paymentTerms=>set({paymentTerms})} options={paymentTermOptions.map(value=>({value,label:value}))}/></div>
   </div>
   <div className="cs-form-grid cs-form-grid-2">{field('remarks','Notes / Remarks','Optional',300)}
    <div className="cs-field"><label htmlFor="cs-vf-status">Status *</label><Select showSearch optionFilterProp="label" id="cs-vf-status" value={draft.active?'Active':'Inactive'} onChange={v=>set({active:v==='Active'})} options={['Active','Inactive'].map(value=>({value,label:value}))}/></div>
   </div>
   <p className="cs-caption cs-form-hint">Reuse the existing vendor record where possible. Current master changes must preserve historical purchasing records.</p>
   {vendor&&<p className="cs-caption cs-form-hint">Vendor code is protected.{usedBy.length?` Changing current contact details does not rewrite ${usedBy.join(', ')}; the vendor name stays as recorded on them.`:''} Inactive status requires a dependency check and confirmation.</p>}
  </Card>
  <Space wrap><Button type="primary" loading={busy} onClick={save}>{vendor?'Save Changes':'Save'}</Button><Button onClick={()=>go(vendor?{view:'vendor-details',vendorId:vendor.id}:{view:'supplier-master'})}>Cancel</Button></Space>
  <p className="cs-caption">Only the vendor name is mandatory here. Optional contact and tax details are validated when supplied; codes remain unique.</p>
 </div>
}
