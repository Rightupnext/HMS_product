import {useState} from 'react';
import {App,Card,Empty,Input,Select,Table} from 'antd';
import {SearchOutlined} from '@ant-design/icons';
import type {StoreVendor} from '../storeData';
import {MoreActions} from '../transactions/txUi';
import {ListFooter} from '../purchase/purchaseUi';
import {useRemembered} from '../reports/reportUi';
import {vendorBlockers,vendorTypes,type Dependents} from './masterData';
import type {MasterStore} from './useMasterStore';
import {masterCaption} from './ItemMasterList';
import DeactivateDialog from './DeactivateDialog';
import type {StoreNav} from '../CentralStoreWorkspace';

export function VendorStatusDialog({vendor,store,deps,onClose}:{vendor:StoreVendor;store:MasterStore;deps:Dependents;onClose:()=>void}){
 const {message}=App.useApp();
 return <DeactivateDialog open kind="Vendor" record={`${vendor.id} · ${vendor.name}`} active={vendor.active} blockers={vendor.active?vendorBlockers(vendor.name,deps):[]}
  description={vendor.active?'An inactive vendor is unavailable for new purchases. Historical Purchase Orders, GRNs and audit information must remain available.':'The vendor becomes available for new purchases again. Historical records are unchanged.'}
  clearText={vendor.active?'No open purchase orders or unposted GRNs are linked to this vendor. Recheck before confirming.':'Reactivating does not change any purchase order or receipt.'}
  onCancel={onClose} onConfirm={async()=>{onClose();const r=await store.setVendorStatus(vendor.id,!vendor.active,deps);if(r.errors?.length)message.error(r.errors[0])}}/>;
}

export default function VendorList({store,deps,go}:{store:MasterStore;deps:Dependents;go:StoreNav}){
 const [query,setQuery]=useRemembered('vendor-master.query','');
 const [type,setType]=useRemembered('vendor-master.type','All types');
 const [status,setStatus]=useRemembered('vendor-master.status','All statuses');
 const [target,setTarget]=useState<StoreVendor|null>(null);
 const rows=store.vendors.filter(v=>`${v.name} ${v.id} ${v.contact} ${v.phone}`.toLowerCase().includes(query.trim().toLowerCase())&&(type==='All types'||v.type===type)&&(status==='All statuses'||(status==='Active')===v.active));
 return <Card className="cs-card">
  <p className="cs-caption cs-list-caption">{masterCaption}</p>
  <div className="cs-filter-grid cs-filter-3">
   <div className="cs-field"><label htmlFor="cs-vm-search">Search</label><Input id="cs-vm-search" allowClear prefix={<SearchOutlined aria-hidden="true"/>} placeholder="Vendor Name, Code, Contact Person or Phone" value={query} onChange={e=>setQuery(e.target.value)}/></div>
   <div className="cs-field"><label htmlFor="cs-vm-type">Vendor Type</label><Select showSearch optionFilterProp="label" id="cs-vm-type" value={type} onChange={setType} options={['All types',...vendorTypes].map(value=>({value,label:value}))}/></div>
   <div className="cs-field"><label htmlFor="cs-vm-status">Status</label><Select showSearch optionFilterProp="label" id="cs-vm-status" value={status} onChange={setStatus} options={['All statuses','Active','Inactive'].map(value=>({value,label:value}))}/></div>
  </div>
  <Table className="cs-table" rowKey="id" dataSource={rows} pagination={false} scroll={{x:1100}} locale={{emptyText:<Empty description="No vendors match the selected filters."/>}} columns={[
   {title:'Vendor Code',dataIndex:'id'},
   {title:'Vendor Name',dataIndex:'name',render:(v:string)=><strong>{v}</strong>},
   {title:'Vendor Type',dataIndex:'type',render:(v:string)=>v||'Not recorded'},
   {title:'Contact Person',dataIndex:'contact',render:(v:string)=>v||'—'},
   {title:'Phone Number',dataIndex:'phone',render:(v:string)=>v||'—'},
   {title:'Email',dataIndex:'email',render:(v:string)=>v||'—'},
   {title:'City',dataIndex:'city',render:(v:string)=>v||'—'},
   {title:'Status',render:(_:unknown,v:StoreVendor)=>v.active?'Active':'Inactive'},
   {title:'Actions',align:'center' as const,render:(_:unknown,v:StoreVendor)=><MoreActions label={v.id} actions={[{key:'view',label:'View',onClick:()=>go({view:'vendor-details',vendorId:v.id})},{key:'edit',label:'Edit',onClick:()=>go({view:'vendor-edit',vendorId:v.id})},{key:'status',label:v.active?'Deactivate':'Reactivate',danger:v.active,onClick:()=>setTarget(v)}]}/>}
  ]}/>
  <ListFooter count={rows.length} label="illustrative master records"/>
  <div className="cs-notes"><p>Vendor names already used by POs and GRNs are reused. Contact details and master codes are fictional design examples. ⋮ View · Edit · Deactivate / Reactivate.</p></div>
  {target&&<VendorStatusDialog vendor={target} store={store} deps={deps} onClose={()=>setTarget(null)}/>}
 </Card>
}
