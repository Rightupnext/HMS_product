// Item and category master rules. Master changes never alter stock; status changes are
// blocked while stock or open transactions still depend on the record.
import {held,saleable,storeBatches,storeItems,storeMovements,type StoreCategory,type StoreItem} from '../storeData';
import type {Indent} from '../indentData';
import type {PurchaseOrder,PurchaseRequest} from '../purchase/purchaseData';
import {outstandingFor,type Grn} from '../purchase/grnData';
import type {IssueReturn,StockIssue} from '../transactions/txData';
import type {Adjustment} from '../transactions/adjData';

export const itemTypes=['Medical Consumable','Surgical Supply','General Supply','Equipment','Other'];
// Units are configured singular for display; item records keep the plural used by stock screens.
export const units:[string,string][]=[['Box','Boxes'],['Piece','Pieces'],['Pack','Packs'],['Bottle','Bottles'],['Pair','Pairs'],['Ream','Reams']];
export const singularUnit=(plural:string)=>units.find(u=>u[1]===plural)?.[0]??plural;
export const pluralUnit=(singular:string)=>units.find(u=>u[0]===singular)?.[1]??singular;
export const trackingOptions=['All tracking settings','Batch & expiry controlled','Batch controlled only','Not tracked'];
export const trackingOf=(i:StoreItem)=>i.batchTracked&&i.expiryTracked!==false?'Batch & expiry controlled':i.batchTracked?'Batch controlled only':'Not tracked';
export const yesNo=(v:boolean|undefined)=>v?'Yes':'No';
export const notRecorded=(v?:string)=>v?.trim()||'Not recorded';
export const nextCode=(prefix:string,ids:string[],width=3)=>`${prefix}-${(Math.max(0,...ids.map(id=>Number(id.split('-').at(-1))||0))+1).toString().padStart(width,'0')}`;

export type Dependents={indents:Indent[];prs:PurchaseRequest[];pos:PurchaseOrder[];grns:Grn[];issues:StockIssue[];returns:IssueReturn[];adjustments:Adjustment[]};
const openIndent=['Draft','Submitted','Under Review','Approved','Partially Issued'];
const openPr=['Draft','Submitted','Under Review','Approved'];
const openPo=['Draft','Pending Approval','Approved'];
const closedGrn=['Posted','Rejected','Cancelled'];
const ids=(list:{id:string}[])=>list.map(x=>x.id).join(', ');
/** Reasons an item cannot be deactivated: recorded stock or open documents that still use it. */
export function itemBlockers(itemId:string,d:Dependents){
 const item=storeItems.find(i=>i.id===itemId);if(!item)return ['Item not found.'];
 const b:string[]=[];
 const stock=saleable(item)+held(item);
 if(stock>0)b.push(`${stock} ${item.unit.toLowerCase()} recorded stock`);
 const has=(lines:{itemId:string}[])=>lines.some(l=>l.itemId===itemId);
 const ind=d.indents.filter(i=>openIndent.includes(i.status)&&has(i.items));if(ind.length)b.push(`open indents ${ids(ind)}`);
 const prs=d.prs.filter(p=>openPr.includes(p.status)&&has(p.items));if(prs.length)b.push(`open purchase requests ${ids(prs)}`);
 const pos=d.pos.filter(p=>has(p.items)&&(openPo.includes(p.status)||(p.status==='Sent to Vendor'&&outstandingFor(p,d.grns,itemId)>0)));if(pos.length)b.push(`open purchase orders ${ids(pos)}`);
 const grns=d.grns.filter(g=>!closedGrn.includes(g.status)&&has(g.lines));if(grns.length)b.push(`unposted GRNs ${ids(grns)}`);
 const iss=d.issues.filter(i=>i.status==='Draft'&&has(i.lines));if(iss.length)b.push(`draft issues ${ids(iss)}`);
 const ret=d.returns.filter(r=>(r.status==='Draft'||r.status==='Pending Verification')&&has(r.lines));if(ret.length)b.push(`open returns ${ids(ret)}`);
 const adj=d.adjustments.filter(a=>a.itemId===itemId&&(a.status==='Draft'||a.status==='Pending Approval'||(a.status==='Approved'&&!a.posted)));if(adj.length)b.push(`open adjustments ${ids(adj)}`);
 return b;
}
/** Once an item has stock history or document references, its unit and tracking settings are locked. */
export function itemUsed(itemId:string,d:Dependents){
 const has=(lines:{itemId:string}[])=>lines.some(l=>l.itemId===itemId);
 return storeMovements.some(m=>m.itemId===itemId)||storeBatches.some(b=>b.itemId===itemId)||d.indents.some(i=>has(i.items))||d.prs.some(p=>has(p.items))||d.pos.some(p=>has(p.items))||d.grns.some(g=>has(g.lines))||d.issues.some(i=>has(i.lines))||d.adjustments.some(a=>a.itemId===itemId)||(storeItems.find(i=>i.id===itemId)?.stockWithoutBatch??0)>0;
}
export const linkedItems=(c:StoreCategory,activeOnly=false)=>storeItems.filter(i=>i.category===c.name&&(!activeOnly||i.active!==false));
export const categoryBlockers=(c:StoreCategory)=>linkedItems(c,true).map(i=>`${i.id} · ${i.name}`);
export const relatedDocuments=(itemId:string,d:Dependents)=>{
 const has=(lines:{itemId:string}[])=>lines.some(l=>l.itemId===itemId);
 const docs=[...d.pos.filter(p=>has(p.items)&&p.status!=='Cancelled'),...d.indents.filter(i=>openIndent.includes(i.status)&&has(i.items))].map(x=>x.id);
 return {docs,batches:storeBatches.filter(b=>b.itemId===itemId).length};
};

// ─── Vendors and store locations ────────────────────────────────────────────
export const vendorTypes=['Medical Supplies','Surgical Supplies','Laboratory Supplies','General Supplies','Equipment Supplier','Other'];
export const paymentTermOptions=['Not configured','Advance','Net 15','Net 30','Net 45','Net 60'];
export const indianStates=['Tamil Nadu','Kerala','Karnataka','Andhra Pradesh','Telangana','Puducherry','Maharashtra','Delhi','Other'];
export const countries=['India','Other'];
export const locationTypes=['Central Store','Main Warehouse','Storage Room','Cold Storage','Restricted Storage','Other'];
export const vendorUsed=(name:string,d:Dependents)=>d.pos.some(p=>p.vendor===name)||d.grns.some(g=>g.vendor===name);
/** Open purchasing documents block vendor deactivation; posted history stays linked. */
export function vendorBlockers(name:string,d:Dependents){
 const b:string[]=[];
 const pos=d.pos.filter(p=>p.vendor===name&&(openPo.includes(p.status)||(p.status==='Sent to Vendor'&&p.items.some(l=>outstandingFor(p,d.grns,l.itemId)>0))));
 if(pos.length)b.push(`${ids(pos)} ${pos.length===1?'has':'have'} outstanding quantities or ${pos.length===1?'is':'are'} not closed`);
 const grns=d.grns.filter(g=>g.vendor===name&&!closedGrn.includes(g.status));
 if(grns.length)b.push(`${ids(grns)} ${grns.length===1?'is':'are'} ${grns.every(g=>g.status==='Draft')?'still in draft':'pending verification or posting'}`);
 return b;
}
export const locationItems=(name:string)=>storeItems.filter(i=>i.location===name);
const locationKey=(code:string,name:string)=>`${code} · ${name}`;
export const locationUsed=(code:string,name:string,d:Dependents)=>locationItems(name).length>0||storeBatches.some(b=>b.location===name)||storeMovements.some(m=>m.location===name)||d.grns.some(g=>g.location===locationKey(code,name)||g.lines.some(l=>l.storage===code))||d.adjustments.some(a=>a.location===name);
/** Remaining stock or unresolved receipts / adjustments at the location block deactivation. */
export function locationBlockers(code:string,name:string,d:Dependents){
 const b:string[]=[];
 const stock=locationItems(name).reduce((n,i)=>n+saleable(i)+held(i),0);
 if(stock>0)b.push(`Stock is still recorded at ${name}`);
 const grns=d.grns.filter(g=>!closedGrn.includes(g.status)&&(g.location===locationKey(code,name)||g.lines.some(l=>l.storage===code)));
 if(grns.length)b.push(`${ids(grns)} ${grns.length===1?'is':'are'} pending verification or posting`);
 const adj=d.adjustments.filter(a=>a.location===name&&(a.status==='Draft'||a.status==='Pending Approval'||(a.status==='Approved'&&!a.posted)));
 if(adj.length)b.push(`open adjustments ${ids(adj)}`);
 return b;
}
