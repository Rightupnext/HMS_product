import {useState} from 'react';
import {Button,Card,Empty,Space} from 'antd';
import {ArrowLeftOutlined} from '@ant-design/icons';
import type {StoreCategory} from '../storeData';
import {InfoPanel} from '../purchase/purchaseUi';
import {linkedItems} from './masterData';
import type {MasterStore} from './useMasterStore';
import {masterCaption} from './ItemMasterList';
import {auditText} from './ItemDetails';
import {CategoryStatusDialog} from './CategoryList';
import type {StoreNav} from '../CentralStoreWorkspace';

const listText=(ids:string[])=>ids.length<=2?ids.join(' and '):`${ids.slice(0,-1).join(', ')} and ${ids[ids.length-1]}`;

export default function CategoryDetails({category,store,go}:{category?:StoreCategory;store:MasterStore;go:StoreNav}){
 const [open,setOpen]=useState(false);
 if(!category)return <Card className="cs-card"><Empty description="Category not found."/><Button onClick={()=>go({view:'category-master'})}>Back to Category Master</Button></Card>;
 const linked=linkedItems(category),activeLinked=linkedItems(category,true);
 return <div className="cs-stack">
  <p className="cs-caption">{masterCaption}</p>
  <Space wrap><Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'category-master'})}>Back to Category Master</Button><Button onClick={()=>go({view:'category-edit',categoryId:category.id})}>Edit Category</Button><Button danger={category.active} onClick={()=>setOpen(true)}>{category.active?'Deactivate':'Reactivate'}</Button></Space>
  <InfoPanel title="Category Information" rows={[
   ['Category code / Name',`${category.id} / ${category.name}`],
   ['Description',category.description||'Not recorded'],
   ['Linked items',linked.length?`${linked.length} illustrative record${linked.length===1?'':'s'}: ${listText(linked.map(i=>i.id))}`:'No linked items'],
   ['Status',category.active?'Active':'Inactive']
  ]}/>
  <InfoPanel title="Audit Information" rows={[['Created by / Date',auditText(category.createdBy,category.createdAt)],['Last updated by / Date',auditText(category.updatedBy,category.updatedAt)]]}/>
  <Space wrap><Button disabled={!linked.length} onClick={()=>go({view:'item-master',category:category.name})}>View Linked Items</Button></Space>
  <p className="cs-caption">View Linked Items opens the existing Item Master list with Category = {category.name}. {activeLinked.length?'Active linked items prevent category deactivation.':'No active linked items block deactivation.'}</p>
  {open&&<CategoryStatusDialog category={category} store={store} onClose={()=>setOpen(false)}/>}
 </div>
}
