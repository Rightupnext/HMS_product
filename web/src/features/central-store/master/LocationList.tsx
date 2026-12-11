import {useState} from 'react';
import {App,Card,Empty,Input,Select,Table} from 'antd';
import {SearchOutlined} from '@ant-design/icons';
import type {StoreLocationRecord} from '../storeData';
import {MoreActions} from '../transactions/txUi';
import {ListFooter} from '../purchase/purchaseUi';
import {useRemembered} from '../reports/reportUi';
import {locationBlockers,locationItems,locationTypes,type Dependents} from './masterData';
import type {MasterStore} from './useMasterStore';
import {masterCaption} from './ItemMasterList';
import DeactivateDialog from './DeactivateDialog';
import type {StoreNav} from '../CentralStoreWorkspace';

export function LocationStatusDialog({location,store,deps,onClose}:{location:StoreLocationRecord;store:MasterStore;deps:Dependents;onClose:()=>void}){
 const {message}=App.useApp();
 return <DeactivateDialog open kind="Store Location" record={`${location.id} · ${location.name}`} active={location.active} blockers={location.active?locationBlockers(location.id,location.name,deps):[]}
  description={location.active?'A location with remaining stock or prohibited unresolved transactions cannot be deactivated. Historical location references must remain available.':'The location becomes selectable for new receipts and stock transactions again.'}
  clearText={location.active?'No stock or unresolved receipts are recorded at this location. Recheck before confirming.':'Reactivating does not move any stock.'}
  onCancel={onClose} onConfirm={async()=>{onClose();const r=await store.setLocationStatus(location.id,!location.active,deps);if(r.errors?.length)message.error(r.errors[0])}}/>;
}

export default function LocationList({store,deps,go}:{store:MasterStore;deps:Dependents;go:StoreNav}){
 const [query,setQuery]=useRemembered('location-master.query','');
 const [type,setType]=useRemembered('location-master.type','All types');
 const [status,setStatus]=useRemembered('location-master.status','All statuses');
 const [target,setTarget]=useState<StoreLocationRecord|null>(null);
 const rows=store.locations.filter(l=>`${l.id} ${l.name}`.toLowerCase().includes(query.trim().toLowerCase())&&(type==='All types'||l.type===type)&&(status==='All statuses'||(status==='Active')===l.active));
 return <Card className="cs-card">
  <p className="cs-caption cs-list-caption">{masterCaption}</p>
  <div className="cs-filter-grid cs-filter-3">
   <div className="cs-field"><label htmlFor="cs-lm-search">Search</label><Input id="cs-lm-search" allowClear prefix={<SearchOutlined aria-hidden="true"/>} placeholder="Location Code or Location Name" value={query} onChange={e=>setQuery(e.target.value)}/></div>
   <div className="cs-field"><label htmlFor="cs-lm-type">Location Type</label><Select showSearch optionFilterProp="label" id="cs-lm-type" value={type} onChange={setType} options={['All types',...locationTypes].map(value=>({value,label:value}))}/></div>
   <div className="cs-field"><label htmlFor="cs-lm-status">Status</label><Select showSearch optionFilterProp="label" id="cs-lm-status" value={status} onChange={setStatus} options={['All statuses','Active','Inactive'].map(value=>({value,label:value}))}/></div>
  </div>
  <Table className="cs-table" rowKey="id" dataSource={rows} pagination={false} scroll={{x:1000}} locale={{emptyText:<Empty description="No locations match the selected filters."/>}} columns={[
   {title:'Location Code',dataIndex:'id'},
   {title:'Location Name',dataIndex:'name',render:(v:string)=><strong>{v}</strong>},
   {title:'Location Type',dataIndex:'type'},
   {title:'Parent Location',render:(_:unknown,l:StoreLocationRecord)=>l.parent||'Not configured'},
   {title:'Building / Block',dataIndex:'building',render:(v:string)=>v||'—'},
   {title:'Floor',dataIndex:'floor',render:(v:string)=>v||'—'},
   {title:'Number of Linked Items',render:(_:unknown,l:StoreLocationRecord)=>locationItems(l.name).length},
   {title:'Status',render:(_:unknown,l:StoreLocationRecord)=>l.active?'Active':'Inactive'},
   {title:'Actions',align:'center' as const,render:(_:unknown,l:StoreLocationRecord)=><MoreActions label={l.id} actions={[{key:'view',label:'View',onClick:()=>go({view:'location-details',locationId:l.id})},{key:'edit',label:'Edit',onClick:()=>go({view:'location-edit',locationId:l.id})},{key:'status',label:l.active?'Deactivate':'Reactivate',danger:l.active,onClick:()=>setTarget(l)}]}/>}
  ]}/>
  <ListFooter count={rows.length} label="illustrative master records"/>
  <div className="cs-notes"><p>Linked counts refer to illustrative inventory records. Parent locations are not configured. ⋮ View · Edit · Deactivate / Reactivate.</p></div>
  {target&&<LocationStatusDialog location={target} store={store} deps={deps} onClose={()=>setTarget(null)}/>}
 </Card>
}
