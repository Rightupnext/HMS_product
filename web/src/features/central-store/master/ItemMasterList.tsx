import {useEffect,useState} from 'react';
import {App,Card,Empty,Input,Select,Table} from 'antd';
import {SearchOutlined} from '@ant-design/icons';
import type {StoreItem} from '../storeData';
import {MoreActions} from '../transactions/txUi';
import {ListFooter} from '../purchase/purchaseUi';
import {useRemembered} from '../reports/reportUi';
import {itemBlockers,itemTypes,singularUnit,trackingOf,trackingOptions,yesNo,type Dependents} from './masterData';
import type {MasterStore} from './useMasterStore';
import DeactivateDialog from './DeactivateDialog';
import type {StoreNav} from '../CentralStoreWorkspace';

export const masterCaption='Fictional demonstration master data · No stock quantities are changed here.';

export default function ItemMasterList({store,deps,category,go}:{store:MasterStore;deps:Dependents;category?:string;go:StoreNav}){
 const [query,setQuery]=useRemembered('item-master.query','');
 const [cat,setCat]=useRemembered('item-master.category',category??'All categories');
 const [type,setType]=useRemembered('item-master.type','All types');
 const [tracking,setTracking]=useRemembered('item-master.tracking',trackingOptions[0]);
 const [status,setStatus]=useRemembered('item-master.status','All statuses');
 const {message}=App.useApp();
 // Opening from a category's View Linked Items always applies that category filter.
 useEffect(()=>{if(category)setCat(category)},[category]);
 const [target,setTarget]=useState<StoreItem|null>(null);
 const rows=store.items.filter(i=>`${i.name} ${i.id} ${i.category}`.toLowerCase().includes(query.trim().toLowerCase())&&(cat==='All categories'||i.category===cat)&&(type==='All types'||i.type===type)&&(tracking===trackingOptions[0]||trackingOf(i)===tracking)&&(status==='All statuses'||(status==='Active')===(i.active!==false)));
 return <Card className="cs-card">
  <p className="cs-caption cs-list-caption">{masterCaption}</p>
  <div className="cs-filter-grid cs-filter-3">
   <div className="cs-field"><label htmlFor="cs-im-search">Search</label><Input id="cs-im-search" allowClear prefix={<SearchOutlined aria-hidden="true"/>} placeholder="Item Name, Item Code or Category" value={query} onChange={e=>setQuery(e.target.value)}/></div>
   <div className="cs-field"><label htmlFor="cs-im-cat">Item Category</label><Select showSearch optionFilterProp="label" id="cs-im-cat" value={cat} onChange={setCat} options={['All categories',...store.categories.map(c=>c.name)].map(value=>({value,label:value}))}/></div>
   <div className="cs-field"><label htmlFor="cs-im-type">Item Type</label><Select showSearch optionFilterProp="label" id="cs-im-type" value={type} onChange={setType} options={['All types',...itemTypes].map(value=>({value,label:value}))}/></div>
  </div>
  <div className="cs-filter-grid cs-form-grid-2 cs-no-top">
   <div className="cs-field"><label htmlFor="cs-im-track">Stock Tracking</label><Select showSearch optionFilterProp="label" id="cs-im-track" value={tracking} onChange={setTracking} options={trackingOptions.map(value=>({value,label:value}))}/></div>
   <div className="cs-field"><label htmlFor="cs-im-status">Status</label><Select showSearch optionFilterProp="label" id="cs-im-status" value={status} onChange={setStatus} options={['All statuses','Active','Inactive'].map(value=>({value,label:value}))}/></div>
  </div>
  <Table className="cs-table" rowKey="id" dataSource={rows} pagination={false} scroll={{x:1240}} locale={{emptyText:<Empty description="No items match the selected filters."/>}} columns={[
   {title:'#',render:(_:unknown,__:StoreItem,i:number)=>i+1,width:50},
   {title:'Item code',dataIndex:'id'},
   {title:'Item name',dataIndex:'name',render:(v:string)=><strong>{v}</strong>},
   {title:'Category',dataIndex:'category'},
   {title:'Stock UOM',render:(_:unknown,i:StoreItem)=>singularUnit(i.unit)},
   {title:'Hsn / sac',render:(_:unknown,i:StoreItem)=>i.hsn||'—'},
   {title:'Tax %',render:(_:unknown,i:StoreItem)=>i.taxPct==null?'—':`${i.taxPct}%`},
   {title:'Reorder level',render:(_:unknown,i:StoreItem)=>i.reorder||'Not set'},
   {title:'Preferred vendor',render:(_:unknown,i:StoreItem)=>i.preferredVendor||'Not assigned'},
   {title:'Batch controlled',render:(_:unknown,i:StoreItem)=>yesNo(i.batchTracked)},
   {title:'Expiry controlled',render:(_:unknown,i:StoreItem)=>yesNo(i.expiryTracked??i.batchTracked)},
   {title:'Active',render:(_:unknown,i:StoreItem)=>yesNo(i.active!==false)},
   {title:'Action',align:'center' as const,render:(_:unknown,i:StoreItem)=><MoreActions label={i.id} actions={[{key:'view',label:'View',onClick:()=>go({view:'item-details',itemId:i.id})},{key:'edit',label:'Edit',onClick:()=>go({view:'item-edit',itemId:i.id})},{key:'status',label:i.active!==false?'Deactivate':'Reactivate',danger:i.active!==false,onClick:()=>setTarget(i)}]}/>}
  ]}/>
  <ListFooter count={rows.length} label="illustrative master records"/>
  <div className="cs-notes"><p>⋮ View · Edit · Deactivate. Actions depend on permission and dependency checks. Inactive records offer Reactivate when permitted.</p><p>— = HSN / SAC or default tax not recorded. Preferred vendors are not assigned. Item type and minimum levels remain in Item Details.</p></div>
  {target&&<DeactivateDialog open kind="Item" record={`${target.id} · ${target.name}`} active={target.active!==false} blockers={target.active!==false?itemBlockers(target.id,deps):[]}
   description={target.active!==false?'This item will no longer be selectable for new transactions. Historical records and existing inventory information will remain available.':'The item becomes selectable for new transactions again. Historical records are unchanged.'}
   clearText={target.active!==false?'No stock or blocking open transactions are linked to this item. Recheck before confirming.':`Category ${target.category} must be active to reactivate this item.`}
   onCancel={()=>setTarget(null)} onConfirm={async()=>{const t=target;setTarget(null);const r=await store.setItemStatus(t.id,t.active===false,deps);if(r.errors?.length)message.error(r.errors[0])}}/>}
 </Card>
}
