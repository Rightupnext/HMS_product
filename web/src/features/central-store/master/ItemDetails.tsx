import {useState} from 'react';
import {App,Button,Card,Empty,Space} from 'antd';
import {ArrowLeftOutlined} from '@ant-design/icons';
import {fmtDate,type StoreItem} from '../storeData';
import {InfoPanel} from '../purchase/purchaseUi';
import {itemBlockers,notRecorded,relatedDocuments,singularUnit,yesNo,type Dependents} from './masterData';
import type {MasterStore} from './useMasterStore';
import {masterCaption} from './ItemMasterList';
import DeactivateDialog from './DeactivateDialog';
import type {StoreNav} from '../CentralStoreWorkspace';

export const auditText=(by?:string,at?:string)=>by?`${by} / ${at?fmtDate(at):'date not recorded'}`:'Not recorded';

export default function ItemDetails({item,store,deps,go}:{item?:StoreItem;store:MasterStore;deps:Dependents;go:StoreNav}){
 const {message}=App.useApp(),[open,setOpen]=useState(false);
 if(!item)return <Card className="cs-card"><Empty description="Item not found."/><Button onClick={()=>go({view:'item-master'})}>Back to Item Master</Button></Card>;
 const active=item.active!==false,u=item.unit.toLowerCase(),blockers=itemBlockers(item.id,deps),rel=relatedDocuments(item.id,deps);
 const linkNote=rel.docs.length||rel.batches?`Existing ${[rel.docs.length?rel.docs.join(', '):'',rel.batches?`${rel.batches} batch record${rel.batches===1?'':'s'}`:''].filter(Boolean).join(' and ')} remain linked to ${item.id}.`:`No documents or batches are linked to ${item.id} yet.`;
 return <div className="cs-stack">
  <p className="cs-caption">{masterCaption}</p>
  <Space wrap><Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'item-master'})}>Back to Item Master</Button><Button onClick={()=>go({view:'item-edit',itemId:item.id})}>Edit Item</Button><Button danger={active} onClick={()=>setOpen(true)}>{active?'Deactivate':'Reactivate'}</Button></Space>
  <InfoPanel title="Basic Information" rows={[
   ['Code / Name',`${item.id} / ${item.name}`],
   ['Category / Item type',`${item.category} / ${item.type??'Not recorded'}`],
   ['Description',notRecorded(item.description)],
   ['Manufacturer / Brand',notRecorded(item.manufacturer)]
  ]}/>
  <InfoPanel title="Inventory Configuration" rows={[
   ['Unit / Batch / Expiry tracking',`${singularUnit(item.unit)} / ${yesNo(item.batchTracked)} / ${yesNo(item.expiryTracked??item.batchTracked)}`],
   ['Minimum / Reorder level',`${item.minimum} ${u} / ${item.reorder?`${item.reorder} ${u}`:'Not configured'}`],
   ['Maximum / Storage conditions',`${item.maximum?`${item.maximum} ${u}`:'Not configured'} / ${notRecorded(item.storage)}`],
   ['HSN / Default purchase unit / Conversion',`${notRecorded(item.hsn)} / ${item.purchaseUnit||'Not set'} / ${item.purchaseUnit?`1 ${item.purchaseUnit.toLowerCase()} = 1 ${singularUnit(item.unit).toLowerCase()} · configured`:'Not configured'}`],
   ['Current status',active?'Active':'Inactive'],
   ...(item.remarks?[['Remarks',item.remarks] as [string,string]]:[])
  ]}/>
  <InfoPanel title="Created and Updated" rows={[['Created by / Date',auditText(item.createdBy,item.createdAt)],['Last updated by / Date',auditText(item.updatedBy,item.updatedAt)]]}/>
  <Space wrap><Button onClick={()=>go({view:'item',itemId:item.id})}>View Inventory Details</Button><Button onClick={()=>go({view:'movement',itemId:item.id})}>View Stock Movement</Button></Space>
  <p className="cs-caption">{linkNote} {active?(blockers.length?'Deactivation is blocked while prohibited open dependencies remain; inventory information stays available.':'No blocking dependencies remain; deactivation is available after confirmation.'):'Inactive items are kept for history and cannot be selected for new transactions.'}</p>
  <DeactivateDialog open={open} kind="Item" record={`${item.id} · ${item.name}`} active={active} blockers={active?blockers:[]}
   description={active?'This item will no longer be selectable for new transactions. Historical records and existing inventory information will remain available.':'The item becomes selectable for new transactions again. Historical records are unchanged.'}
   clearText={active?'No stock or blocking open transactions are linked to this item. Recheck before confirming.':`Category ${item.category} must be active to reactivate this item.`}
   onCancel={()=>setOpen(false)} onConfirm={async()=>{setOpen(false);const r=await store.setItemStatus(item.id,!active,deps);if(r.errors?.length)message.error(r.errors[0])}}/>
 </div>
}
