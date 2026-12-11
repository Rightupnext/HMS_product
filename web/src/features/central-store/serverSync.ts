// Server mode for the central store: the API owns all records and posts stock.
// Every mutation answers with a full snapshot, which replaces local state in one place.
import {App} from 'antd';
import {http} from '../../shared/api/http';
import {serverMode} from '../../shared/api/dataSource';
import {setStoreToday,storeBatches,storeCategories,storeCategoryMaster,storeItems,storeLocationMaster,storeMovements,storeVendorMaster,type StockMovement,type StoreBatch,type StoreCategory,type StoreItem,type StoreLocationRecord,type StoreVendor} from './storeData';
import type {Indent} from './indentData';
import {vendors,type PurchaseOrder,type PurchaseRequest} from './purchase/purchaseData';
import {receivingLocations,vendorCodes,type Grn} from './purchase/grnData';
import type {IssueReturn,StockIssue} from './transactions/txData';
import type {Adjustment} from './transactions/adjData';

export {serverMode};
export type Snapshot={categories:StoreCategory[];items:StoreItem[];batches:StoreBatch[];movements:StockMovement[];vendors:StoreVendor[];locations:StoreLocationRecord[];indents:Indent[];prs:PurchaseRequest[];pos:PurchaseOrder[];grns:Grn[];issues:StockIssue[];returns:IssueReturn[];adjustments:Adjustment[];today:string};
export type Reply={id?:string;blockers?:string[];snapshot:Snapshot};

let last:Snapshot|null=null;
const listeners=new Set<(s:Snapshot)=>void>();
export const lastSnapshot=()=>last;
export function onSnapshot(fn:(s:Snapshot)=>void){listeners.add(fn);return()=>{listeners.delete(fn)}}

/** Replaces the shared inventory lists in place (screens read them directly) and notifies the stores. */
export function applySnapshot(s:Snapshot){
 setStoreToday(s.today);
 storeItems.splice(0,storeItems.length,...s.items);
 storeBatches.splice(0,storeBatches.length,...s.batches);
 storeMovements.splice(0,storeMovements.length,...s.movements);
 storeVendorMaster.splice(0,storeVendorMaster.length,...s.vendors);
 storeLocationMaster.splice(0,storeLocationMaster.length,...s.locations);
 vendors.splice(0,vendors.length,...s.vendors.filter(v=>v.active).map(v=>v.name));
 for(const k of Object.keys(vendorCodes))delete vendorCodes[k];
 for(const v of s.vendors)vendorCodes[v.name]=v.id;
 storeCategoryMaster.splice(0,storeCategoryMaster.length,...s.categories);
 storeCategories.splice(0,storeCategories.length,...s.categories.filter(c=>c.active).map(c=>c.name));
 const activeLocations=s.locations.filter(l=>l.active);
 if(activeLocations.length)receivingLocations.splice(0,receivingLocations.length,...activeLocations.map(l=>`${l.id} · ${l.name}`));
 last=s;listeners.forEach(l=>l(s));
}
export async function loadServerSnapshot(){applySnapshot(await http<Snapshot>('/central-store/snapshot'))}

type Method='POST'|'PUT'|'DELETE';
async function command(method:Method,path:string,body?:unknown){
 const reply=await http<Reply>('/central-store'+path,{method,body:body===undefined?undefined:JSON.stringify(body),timeoutMs:20000});
 applySnapshot(reply.snapshot);
 return reply;
}
/** Sends one central store command; shows the outcome and returns the reply, or undefined on failure. */
export function useRemote(){
 const {message}=App.useApp();
 return async(method:Method,path:string,body?:unknown,success?:string|((r:Reply)=>string))=>{
  try{const reply=await command(method,path,body);if(success)message.success(typeof success==='function'?success(reply):success);return reply}
  catch(e){message.error(e instanceof Error?e.message:'The request failed. Records are unchanged.');return undefined}
 };
}
