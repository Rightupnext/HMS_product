import {useEffect,useState} from 'react';
import {App} from 'antd';
import {storeCategories,storeCategoryMaster,storeItems,storeLocationMaster,storeVendorMaster,type StoreCategory,type StoreItem,type StoreLocationRecord,type StoreVendor} from '../storeData';
import {vendors} from '../purchase/purchaseData';
import {receivingLocations,vendorCodes} from '../purchase/grnData';
import {nowStamp} from '../purchase/purchaseData';
import {onSnapshot,serverMode,useRemote} from '../serverSync';
import {categoryBlockers,itemBlockers,itemUsed,locationBlockers,locationUsed,nextCode,vendorBlockers,vendorUsed,type Dependents} from './masterData';

export type ItemInput={name:string;category:string;type:string;manufacturer:string;description:string;unit:string;minimum:number;reorder:number;batchTracked:boolean;expiryTracked:boolean;storage:string;hsn:string;purchaseUnit:string;active:boolean;remarks:string};
export type CategoryInput={name:string;description:string;active:boolean};
export type MasterResult={id?:string;errors?:string[]};
export type VendorInput=Omit<StoreVendor,'id'|'createdBy'|'createdAt'|'updatedBy'|'updatedAt'>;
export type LocationInput=Omit<StoreLocationRecord,'id'|'createdBy'|'createdAt'|'updatedBy'|'updatedAt'>;

const KEY='prems.central-store.master';
const masterFields=(i:StoreItem)=>{const {stockWithoutBatch,...rest}=i;return rest};
let restored=false;
/** Demo mode: re-applies saved master edits onto the shared item list once, before stock is replayed. */
function restoreLocal(){
 if(restored||serverMode)return;restored=true;
 try{
  const saved=JSON.parse(localStorage.getItem(KEY)||'null') as {items?:StoreItem[];categories?:StoreCategory[];vendors?:StoreVendor[];locations?:StoreLocationRecord[]}|null;
  if(saved?.vendors?.length)storeVendorMaster.splice(0,storeVendorMaster.length,...saved.vendors);
  if(saved?.locations?.length)storeLocationMaster.splice(0,storeLocationMaster.length,...saved.locations);
  saved?.items?.forEach(s=>{const existing=storeItems.find(i=>i.id===s.id);if(existing)Object.assign(existing,s,{stockWithoutBatch:existing.stockWithoutBatch});else storeItems.push({...s,stockWithoutBatch:s.batchTracked?undefined:0})});
  if(saved?.categories?.length)storeCategoryMaster.splice(0,storeCategoryMaster.length,...saved.categories);
 }catch{}
 syncCategoryNames();syncVendorLists();syncLocationLists();
}
/** Pickers list active vendors and locations; codes stay available for every historical name. */
export function syncVendorLists(){vendors.splice(0,vendors.length,...storeVendorMaster.filter(v=>v.active).map(v=>v.name));for(const k of Object.keys(vendorCodes))delete vendorCodes[k];storeVendorMaster.forEach(v=>{vendorCodes[v.name]=v.id})}
export function syncLocationLists(){const active=storeLocationMaster.filter(l=>l.active);if(active.length)receivingLocations.splice(0,receivingLocations.length,...active.map(l=>`${l.id} · ${l.name}`))}
export function syncCategoryNames(){storeCategories.splice(0,storeCategories.length,...storeCategoryMaster.filter(c=>c.active).map(c=>c.name))}
const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify({items:storeItems.map(masterFields),categories:storeCategoryMaster,vendors:storeVendorMaster,locations:storeLocationMaster}))}catch{}};

export function itemErrors(input:ItemInput,existing:StoreItem|undefined,deps:Dependents){
 const e:string[]=[];
 if(!input.name.trim())e.push('Enter the item name.');
 else if(storeItems.some(i=>i.id!==existing?.id&&i.name.trim().toLowerCase()===input.name.trim().toLowerCase()))e.push(`An item named ${input.name.trim()} already exists.`);
 const cat=storeCategoryMaster.find(c=>c.name===input.category);
 if(!cat)e.push('Select an item category.');else if(!cat.active&&cat.name!==existing?.category)e.push('Only active categories can be selected.');
 if(!input.type)e.push('Select the item type.');
 if(!input.unit)e.push('Select the unit of measurement.');
 if(!Number.isInteger(input.minimum)||input.minimum<0)e.push('Minimum stock level must be zero or more.');
 if(input.reorder&&input.reorder<input.minimum)e.push('Reorder level cannot be below the minimum stock level.');
 if(input.expiryTracked&&!input.batchTracked)e.push('Expiry tracking requires batch tracking.');
 if(existing&&itemUsed(existing.id,deps)&&(input.unit!==existing.unit||input.batchTracked!==existing.batchTracked||input.expiryTracked!==(existing.expiryTracked??existing.batchTracked)))e.push('Units and tracking are locked for this used item.');
 if(existing&&existing.active!==false&&!input.active){const b=itemBlockers(existing.id,deps);if(b.length)e.push(`Deactivation is blocked: ${b.join('; ')}.`)}
 return e;
}
export function categoryErrors(input:CategoryInput,existing?:StoreCategory){
 const e:string[]=[];
 if(!input.name.trim())e.push('Enter the category name.');
 else if(storeCategoryMaster.some(c=>c.id!==existing?.id&&c.name.trim().toLowerCase()===input.name.trim().toLowerCase()))e.push(`A category named ${input.name.trim()} already exists.`);
 if(existing?.active&&!input.active){const b=categoryBlockers(existing);if(b.length)e.push(`Deactivation is blocked by active linked items: ${b.join(', ')}.`)}
 return e;
}

const email=/^[^\s@]+@[^\s@]+\.[^\s@]+$/,phone=/^[0-9+\- ]{6,15}$/,gstin=/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/,pan=/^[A-Z]{5}[0-9]{4}[A-Z]$/;
export function vendorErrors(input:VendorInput,existing:StoreVendor|undefined,deps:Dependents){
 const e:string[]=[];
 if(!input.name.trim())e.push('Enter the vendor name.');
 else if(storeVendorMaster.some(v=>v.id!==existing?.id&&v.name.trim().toLowerCase()===input.name.trim().toLowerCase()))e.push(`A vendor named ${input.name.trim()} already exists.`);
 if(existing&&input.name.trim()!==existing.name&&vendorUsed(existing.name,deps))e.push('The vendor name is locked because POs or GRNs already use it.');
 if(input.email&&!email.test(input.email))e.push('Enter a valid email address.');
 if(input.phone&&!phone.test(input.phone))e.push('Enter a valid phone number.');
 if(input.altPhone&&!phone.test(input.altPhone))e.push('Enter a valid alternate phone number.');
 if(input.country==='India'&&input.postal&&!/^[1-9][0-9]{5}$/.test(input.postal))e.push('Enter a 6-digit Indian postal code.');
 if(input.gstin&&!gstin.test(input.gstin.toUpperCase()))e.push('Enter a valid 15-character GSTIN.');
 if(input.pan&&!pan.test(input.pan.toUpperCase()))e.push('Enter a valid PAN (e.g. ABCDE1234F).');
 if(existing?.active&&!input.active){const b=vendorBlockers(existing.name,deps);if(b.length)e.push(`Deactivation is blocked: ${b.join('; ')}.`)}
 return e;
}
export function locationErrors(input:LocationInput,existing:StoreLocationRecord|undefined,deps:Dependents){
 const e:string[]=[];
 if(!input.name.trim())e.push('Enter the location name.');
 else if(storeLocationMaster.some(l=>l.id!==existing?.id&&l.name.trim().toLowerCase()===input.name.trim().toLowerCase()))e.push(`A location named ${input.name.trim()} already exists.`);
 if(!input.type)e.push('Select the location type.');
 if(existing&&input.name.trim()!==existing.name&&locationUsed(existing.id,existing.name,deps))e.push('The location name is locked because stock or transactions reference it.');
 if(existing?.active&&!input.active){const b=locationBlockers(existing.id,existing.name,deps);if(b.length)e.push(`Deactivation is blocked: ${b.join('; ')}.`)}
 return e;
}

export function useMasterStore(userName:string){
 restoreLocal();
 const {message}=App.useApp(),remote=useRemote();
 const [,setVersion]=useState(0);
 const refresh=()=>setVersion(v=>v+1);
 useEffect(()=>serverMode?onSnapshot(refresh):undefined,[]);
 const stamp=()=>({updatedBy:userName,updatedAt:nowStamp()});

 async function saveItem(existingId:string|undefined,input:ItemInput,deps:Dependents):Promise<MasterResult>{
  const existing=storeItems.find(i=>i.id===existingId),errors=itemErrors(input,existing,deps);
  if(errors.length)return {errors};
  if(serverMode){const r=await remote(existingId?'PUT':'POST',existingId?`/items/${existingId}`:'/items',input,r=>`${r.id} ${existingId?'updated':'created'}. No stock quantities changed.`);return r?{id:r.id}:{errors:[]}}
  const data={...input,name:input.name.trim(),reorder:input.reorder||0};
  let id:string;
  if(existing){Object.assign(existing,data,stamp());id=existing.id}
  else{id=nextCode('ST',storeItems.map(i=>i.id));storeItems.push({...data,id,location:'Central Store',stockWithoutBatch:data.batchTracked?undefined:0,createdBy:userName,createdAt:nowStamp(),...stamp()})}
  persist();refresh();message.success(`${id} ${existing?'updated':'created'}. No stock quantities changed.`);
  return {id};
 }
 async function setItemStatus(id:string,active:boolean,deps:Dependents):Promise<MasterResult>{
  const item=storeItems.find(i=>i.id===id);if(!item)return {errors:['Item not found.']};
  if(!active){const b=itemBlockers(id,deps);if(b.length)return {errors:[`Deactivation is blocked: ${b.join('; ')}.`]}}
  else if(!storeCategoryMaster.find(c=>c.name===item.category)?.active)return {errors:[`Reactivate category ${item.category} first.`]};
  if(serverMode){const r=await remote('POST',`/items/${id}/status`,{active},`${id} ${active?'reactivated':'deactivated'}. Historical records are preserved.`);return r?{id}:{errors:[]}}
  Object.assign(item,{active},stamp());persist();refresh();
  message.success(`${id} ${active?'reactivated':'deactivated'}. Historical records are preserved.`);
  return {id};
 }
 async function saveCategory(existingId:string|undefined,input:CategoryInput):Promise<MasterResult>{
  const existing=storeCategoryMaster.find(c=>c.id===existingId),errors=categoryErrors(input,existing);
  if(errors.length)return {errors};
  if(serverMode){const r=await remote(existingId?'PUT':'POST',existingId?`/categories/${existingId}`:'/categories',input,r=>`${r.id} ${existingId?'updated':'created'}.`);return r?{id:r.id}:{errors:[]}}
  const name=input.name.trim();let id:string;
  if(existing){
   // Renaming keeps item links: items reference the category by name.
   storeItems.filter(i=>i.category===existing.name).forEach(i=>{i.category=name});
   Object.assign(existing,{...input,name},stamp());id=existing.id;
  }else{id=nextCode('CAT',storeCategoryMaster.map(c=>c.id));storeCategoryMaster.push({id,...input,name,createdBy:userName,createdAt:nowStamp(),...stamp()})}
  syncCategoryNames();persist();refresh();message.success(`${id} ${existing?'updated':'created'}.`);
  return {id};
 }
 async function setCategoryStatus(id:string,active:boolean):Promise<MasterResult>{
  const c=storeCategoryMaster.find(x=>x.id===id);if(!c)return {errors:['Category not found.']};
  if(!active){const b=categoryBlockers(c);if(b.length)return {errors:[`Deactivation is blocked by active linked items: ${b.join(', ')}.`]}}
  if(serverMode){const r=await remote('POST',`/categories/${id}/status`,{active},`${id} ${active?'reactivated':'deactivated'}.`);return r?{id}:{errors:[]}}
  Object.assign(c,{active},stamp());syncCategoryNames();persist();refresh();
  message.success(`${id} ${active?'reactivated':'deactivated'}.`);
  return {id};
 }

 async function saveVendor(existingId:string|undefined,input:VendorInput,deps:Dependents):Promise<MasterResult>{
  const existing=storeVendorMaster.find(v=>v.id===existingId),errors=vendorErrors(input,existing,deps);
  if(errors.length)return {errors};
  const data={...input,name:input.name.trim(),gstin:input.gstin.toUpperCase(),pan:input.pan.toUpperCase()};
  if(serverMode){const r=await remote(existingId?'PUT':'POST',existingId?`/vendors/${existingId}`:'/vendors',data,r=>`${r.id} ${existingId?'updated':'created'}.`);return r?{id:r.id}:{errors:[]}}
  let id:string;
  if(existing){Object.assign(existing,data,stamp());id=existing.id}
  else{id=nextCode('VEN',storeVendorMaster.map(v=>v.id));storeVendorMaster.push({...data,id,createdBy:userName,createdAt:nowStamp(),...stamp()})}
  syncVendorLists();persist();refresh();message.success(`${id} ${existing?'updated':'created'}. Historical POs and GRNs are unchanged.`);
  return {id};
 }
 async function setVendorStatus(id:string,active:boolean,deps:Dependents):Promise<MasterResult>{
  const v=storeVendorMaster.find(x=>x.id===id);if(!v)return {errors:['Vendor not found.']};
  if(!active){const b=vendorBlockers(v.name,deps);if(b.length)return {errors:[`Deactivation is blocked: ${b.join('; ')}.`]}}
  if(serverMode){const r=await remote('POST',`/vendors/${id}/status`,{active},`${id} ${active?'reactivated':'deactivated'}.`);return r?{id}:{errors:[]}}
  Object.assign(v,{active},stamp());syncVendorLists();persist();refresh();
  message.success(`${id} ${active?'reactivated':'deactivated'}. Historical purchasing records are preserved.`);
  return {id};
 }
 async function saveLocation(existingId:string|undefined,input:LocationInput,deps:Dependents):Promise<MasterResult>{
  const existing=storeLocationMaster.find(l=>l.id===existingId),errors=locationErrors(input,existing,deps);
  if(errors.length)return {errors};
  const data={...input,name:input.name.trim()};
  if(serverMode){const r=await remote(existingId?'PUT':'POST',existingId?`/locations/${existingId}`:'/locations',data,r=>`${r.id} ${existingId?'updated':'created'}. No stock moved.`);return r?{id:r.id}:{errors:[]}}
  let id:string;
  if(existing){Object.assign(existing,data,stamp());id=existing.id}
  else{id=nextCode('LOC',storeLocationMaster.map(l=>l.id));storeLocationMaster.push({...data,id,createdBy:userName,createdAt:nowStamp(),...stamp()})}
  syncLocationLists();persist();refresh();message.success(`${id} ${existing?'updated':'created'}. No stock moved.`);
  return {id};
 }
 async function setLocationStatus(id:string,active:boolean,deps:Dependents):Promise<MasterResult>{
  const l=storeLocationMaster.find(x=>x.id===id);if(!l)return {errors:['Location not found.']};
  if(!active){const b=locationBlockers(l.id,l.name,deps);if(b.length)return {errors:[`Deactivation is blocked: ${b.join('; ')}.`]}}
  if(serverMode){const r=await remote('POST',`/locations/${id}/status`,{active},`${id} ${active?'reactivated':'deactivated'}.`);return r?{id}:{errors:[]}}
  Object.assign(l,{active},stamp());syncLocationLists();persist();refresh();
  message.success(`${id} ${active?'reactivated':'deactivated'}. Historical location references are preserved.`);
  return {id};
 }
 return {items:storeItems,categories:storeCategoryMaster,vendors:storeVendorMaster,locations:storeLocationMaster,saveItem,setItemStatus,saveCategory,setCategoryStatus,saveVendor,setVendorStatus,saveLocation,setLocationStatus};
}
export type MasterStore=ReturnType<typeof useMasterStore>;
