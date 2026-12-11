import React from 'react';
import {Button} from 'antd';
import {PlusOutlined} from '@ant-design/icons';
import ItemMasterList from './ItemMasterList';
import ItemForm from './ItemForm';
import ItemDetails from './ItemDetails';
import CategoryList from './CategoryList';
import CategoryForm from './CategoryForm';
import CategoryDetails from './CategoryDetails';
import VendorList from './VendorList';
import VendorForm from './VendorForm';
import VendorDetails from './VendorDetails';
import LocationList from './LocationList';
import LocationForm from './LocationForm';
import LocationDetails from './LocationDetails';
import type {Dependents} from './masterData';
import type {MasterStore} from './useMasterStore';
import type {StoreNav,StoreTarget,StoreView} from '../CentralStoreWorkspace';

export const masterViews=['item-master','item-create','item-edit','item-details','category-master','category-create','category-edit','category-details','supplier-master','vendor-create','vendor-edit','vendor-details','location-master','location-create','location-edit','location-details'] as const;
export type MasterView=typeof masterViews[number];
export const isMasterView=(v:StoreView):v is MasterView=>(masterViews as readonly string[]).includes(v);
export const masterMenuKey=(v:MasterView)=>v.startsWith('item')?'item-master':v.startsWith('category')?'category-master':v.startsWith('vendor')||v==='supplier-master'?'supplier-master':'location-master';

export function masterHeading(view:MasterView,target:StoreTarget,store:MasterStore):[string,string]{
 const item=store.items.find(i=>i.id===target.itemId),cat=store.categories.find(c=>c.id===target.categoryId);
 const vendor=store.vendors.find(v=>v.id===target.vendorId),loc=store.locations.find(l=>l.id===target.locationId);
 switch(view){
  case 'supplier-master':return ['Vendor Master','Maintain supplier reference records for purchasing and goods receipt.'];
  case 'vendor-create':return ['Add Vendor','Create one supplier record and reuse it across procurement.'];
  case 'vendor-edit':return [`Edit Vendor — ${vendor?.id??''}`,'Update current reference details; preserve historical PO and GRN snapshots.'];
  case 'vendor-details':return [vendor?`${vendor.name} — ${vendor.id}`:'Vendor Details',vendor?`${vendor.active?'Active':'Inactive'} · procurement supplier, with fictional contact examples.`:''];
  case 'location-master':return ['Store Location Master','Maintain receipt and storage locations without changing stock.'];
  case 'location-create':return ['Add Store Location','Add a storage reference; receive stock through the existing GRN workflow.'];
  case 'location-edit':return [`Edit Store Location — ${loc?.id??''}`,'Preserve existing stock and transaction references.'];
  case 'location-details':return [loc?`${loc.name} — ${loc.id}`:'Store Location Details',loc?`${loc.active?'Active':'Inactive'} · storage location reference.`:''];
  case 'item-master':return ['Item Master','Maintain item reference data used across Central Store.'];
  case 'item-create':return ['Add Item','Create reference data; opening stock is recorded through the existing authorized workflow.'];
  case 'item-edit':return [`Edit Item — ${item?.id??''}`,'Update permitted settings without rewriting past transactions.'];
  case 'item-details':return [item?`${item.name} — ${item.id}`:'Item Details',item?`${item.active!==false?'Active':'Inactive'} · item master reference record.`:''];
  case 'category-master':return ['Item Category Master','Maintain the categories used by items and Central Store filters.'];
  case 'category-create':return ['Add Category','Create a category without duplicating an existing name.'];
  case 'category-edit':return [`Edit Category — ${cat?.id??''}`,'Preserve the code and linked item references.'];
  case 'category-details':return [cat?`${cat.name} — ${cat.id}`:'Category Details',cat?`${cat.active?'Active':'Inactive'} · linked category reference.`:''];
 }
}
export function masterAction(view:MasterView,go:StoreNav):React.ReactNode{
 if(view==='item-master')return <Button type="primary" icon={<PlusOutlined aria-hidden="true"/>} onClick={()=>go({view:'item-create'})}>Add Item</Button>;
 if(view==='supplier-master')return <Button type="primary" icon={<PlusOutlined aria-hidden="true"/>} onClick={()=>go({view:'vendor-create'})}>Add Vendor</Button>;
 if(view==='location-master')return <Button type="primary" icon={<PlusOutlined aria-hidden="true"/>} onClick={()=>go({view:'location-create'})}>Add Store Location</Button>;
 if(view==='category-master')return <Button type="primary" icon={<PlusOutlined aria-hidden="true"/>} onClick={()=>go({view:'category-create'})}>Add Category</Button>;
 return null;
}

export default function MasterScreens({view,target,store,deps,go,jump,serial,onDirty}:{view:MasterView;target:StoreTarget;store:MasterStore;deps:Dependents;go:StoreNav;jump:StoreNav;serial:number;onDirty:(dirty:boolean)=>void}){
 const item=store.items.find(i=>i.id===target.itemId),cat=store.categories.find(c=>c.id===target.categoryId);
 const vendor=store.vendors.find(v=>v.id===target.vendorId),loc=store.locations.find(l=>l.id===target.locationId);
 switch(view){
  case 'supplier-master':return <VendorList key={serial} store={store} deps={deps} go={go}/>;
  case 'vendor-create':return <VendorForm key={'new'+serial} store={store} deps={deps} go={go} jump={jump} onDirty={onDirty}/>;
  case 'vendor-edit':return vendor?<VendorForm key={vendor.id+serial} vendor={vendor} store={store} deps={deps} go={go} jump={jump} onDirty={onDirty}/>:<VendorDetails store={store} deps={deps} go={go}/>;
  case 'vendor-details':return <VendorDetails vendor={vendor} store={store} deps={deps} go={go}/>;
  case 'location-master':return <LocationList key={serial} store={store} deps={deps} go={go}/>;
  case 'location-create':return <LocationForm key={'new'+serial} store={store} deps={deps} go={go} jump={jump} onDirty={onDirty}/>;
  case 'location-edit':return loc?<LocationForm key={loc.id+serial} location={loc} store={store} deps={deps} go={go} jump={jump} onDirty={onDirty}/>:<LocationDetails store={store} deps={deps} go={go}/>;
  case 'location-details':return <LocationDetails location={loc} store={store} deps={deps} go={go}/>;
  case 'item-master':return <ItemMasterList key={serial} store={store} deps={deps} category={target.category} go={go}/>;
  case 'item-create':return <ItemForm key={'new'+serial} store={store} deps={deps} go={go} jump={jump} onDirty={onDirty}/>;
  case 'item-edit':return item?<ItemForm key={item.id+serial} item={item} store={store} deps={deps} go={go} jump={jump} onDirty={onDirty}/>:<ItemDetails store={store} deps={deps} go={go}/>;
  case 'item-details':return <ItemDetails item={item} store={store} deps={deps} go={go}/>;
  case 'category-master':return <CategoryList key={serial} store={store} go={go}/>;
  case 'category-create':return <CategoryForm key={'new'+serial} store={store} go={go} jump={jump} onDirty={onDirty}/>;
  case 'category-edit':return cat?<CategoryForm key={cat.id+serial} category={cat} store={store} go={go} jump={jump} onDirty={onDirty}/>:<CategoryDetails store={store} go={go}/>;
  case 'category-details':return <CategoryDetails category={cat} store={store} go={go}/>;
 }
}
