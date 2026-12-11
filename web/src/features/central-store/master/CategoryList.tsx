import {useState} from 'react';
import {App,Card,Empty,Input,Select,Table} from 'antd';
import {SearchOutlined} from '@ant-design/icons';
import type {StoreCategory} from '../storeData';
import {MoreActions} from '../transactions/txUi';
import {ListFooter} from '../purchase/purchaseUi';
import {useRemembered} from '../reports/reportUi';
import {categoryBlockers,linkedItems} from './masterData';
import type {MasterStore} from './useMasterStore';
import {masterCaption} from './ItemMasterList';
import DeactivateDialog from './DeactivateDialog';
import type {StoreNav} from '../CentralStoreWorkspace';

export function CategoryStatusDialog({category,store,onClose}:{category:StoreCategory;store:MasterStore;onClose:()=>void}){
 const {message}=App.useApp(),blockers=category.active?categoryBlockers(category):[];
 return <DeactivateDialog open kind="Category" record={`${category.id} · ${category.name}`} active={category.active} blockers={blockers.length?[`${blockers.length} active linked item${blockers.length===1?'':'s'}: ${blockers.join(' and ')}`]:[]}
  description={category.active?'A category used by active items cannot be deactivated. Keep existing item and transaction references available.':'The category becomes selectable for new items again. Linked items keep their current status.'}
  clearText={category.active?'No active items are linked to this category. Recheck before confirming.':'Reactivating does not change any item or stock record.'}
  onCancel={onClose} onConfirm={async()=>{onClose();const r=await store.setCategoryStatus(category.id,!category.active);if(r.errors?.length)message.error(r.errors[0])}}/>;
}

export default function CategoryList({store,go}:{store:MasterStore;go:StoreNav}){
 const [query,setQuery]=useRemembered('category-master.query','');
 const [status,setStatus]=useRemembered('category-master.status','All statuses');
 const [target,setTarget]=useState<StoreCategory|null>(null);
 const rows=store.categories.filter(c=>`${c.name} ${c.id}`.toLowerCase().includes(query.trim().toLowerCase())&&(status==='All statuses'||(status==='Active')===c.active));
 return <Card className="cs-card">
  <p className="cs-caption cs-list-caption">{masterCaption}</p>
  <div className="cs-filter-grid cs-form-grid-2 cs-no-top">
   <div className="cs-field"><label htmlFor="cs-cm-search">Search</label><Input id="cs-cm-search" allowClear prefix={<SearchOutlined aria-hidden="true"/>} placeholder="Category Name or Category Code" value={query} onChange={e=>setQuery(e.target.value)}/></div>
   <div className="cs-field"><label htmlFor="cs-cm-status">Status</label><Select showSearch optionFilterProp="label" id="cs-cm-status" value={status} onChange={setStatus} options={['All statuses','Active','Inactive'].map(value=>({value,label:value}))}/></div>
  </div>
  <Table className="cs-table cs-form-row" rowKey="id" dataSource={rows} pagination={false} scroll={{x:900}} locale={{emptyText:<Empty description="No categories match the selected filters."/>}} columns={[
   {title:'Category Code',dataIndex:'id'},
   {title:'Category Name',dataIndex:'name',render:(v:string)=><strong>{v}</strong>},
   {title:'Description',dataIndex:'description',render:(v:string)=>v||'—'},
   {title:'Number of Linked Items',render:(_:unknown,c:StoreCategory)=>linkedItems(c).length},
   {title:'Status',render:(_:unknown,c:StoreCategory)=>c.active?'Active':'Inactive'},
   {title:'Actions',align:'center' as const,render:(_:unknown,c:StoreCategory)=><MoreActions label={c.id} actions={[{key:'view',label:'View',onClick:()=>go({view:'category-details',categoryId:c.id})},{key:'edit',label:'Edit',onClick:()=>go({view:'category-edit',categoryId:c.id})},{key:'status',label:c.active?'Deactivate':'Reactivate',danger:c.active,onClick:()=>setTarget(c)}]}/>}
  ]}/>
  <ListFooter count={rows.length} label="illustrative master records"/>
  <div className="cs-notes"><p>Linked counts refer to the {store.items.length} illustrative Item Master records. ⋮ View · Edit · Deactivate.</p></div>
  {target&&<CategoryStatusDialog category={target} store={store} onClose={()=>setTarget(null)}/>}
 </Card>
}
