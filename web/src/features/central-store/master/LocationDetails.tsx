import {useState} from 'react';
import {Button,Card,Empty,Space} from 'antd';
import {ArrowLeftOutlined} from '@ant-design/icons';
import type {StoreLocationRecord} from '../storeData';
import {InfoPanel} from '../purchase/purchaseUi';
import {locationItems,notRecorded,type Dependents} from './masterData';
import type {MasterStore} from './useMasterStore';
import {masterCaption} from './ItemMasterList';
import {auditText} from './ItemDetails';
import {LocationStatusDialog} from './LocationList';
import type {StoreNav} from '../CentralStoreWorkspace';

export default function LocationDetails({location,store,deps,go}:{location?:StoreLocationRecord;store:MasterStore;deps:Dependents;go:StoreNav}){
 const [open,setOpen]=useState(false);
 if(!location)return <Card className="cs-card"><Empty description="Location not found."/><Button onClick={()=>go({view:'location-master'})}>Back to Location Master</Button></Card>;
 const linked=locationItems(location.name).length;
 return <div className="cs-stack">
  <p className="cs-caption">{masterCaption}</p>
  <Space wrap><Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'location-master'})}>Back to Location Master</Button><Button onClick={()=>go({view:'location-edit',locationId:location.id})}>Edit Location</Button><Button danger={location.active} onClick={()=>setOpen(true)}>{location.active?'Deactivate':'Reactivate'}</Button></Space>
  <InfoPanel title="Location Information" rows={[
   ['Code / Name / Type',`${location.id} / ${location.name} / ${location.type}`],
   ['Description',notRecorded(location.description)],
   ['Building / Floor / Room',`${notRecorded(location.building)} / ${notRecorded(location.floor)} / ${notRecorded(location.room)}`],
   ['Address / Notes',notRecorded(location.notes)],
   ['Parent location',location.parent||'Not configured · flat location structure']
  ]}/>
  <InfoPanel title="Storage and Links" rows={[['Storage conditions',notRecorded(location.storage)],['Storage restrictions',notRecorded(location.restrictions)],['Linked items / Status',`${linked} illustrative inventory item${linked===1?'':'s'} / ${location.active?'Active':'Inactive'}`]]}/>
  <InfoPanel title="Audit Information" rows={[['Created by / Date',auditText(location.createdBy,location.createdAt)],['Last updated by / Date',auditText(location.updatedBy,location.updatedAt)]]}/>
  <Space wrap><Button disabled={!linked} onClick={()=>go({view:'inventory',location:location.name})}>View Inventory at Location</Button></Space>
  <p className="cs-caption">Open the existing Inventory Management list filtered to {location.name}. Current quantities and transactions are maintained in their existing modules.</p>
  {open&&<LocationStatusDialog location={location} store={store} deps={deps} onClose={()=>setOpen(false)}/>}
 </div>
}
