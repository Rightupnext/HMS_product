// Item and category master actions. Master changes never alter stock; deactivation is blocked
// while recorded stock or open documents still depend on the record (mirrors frontend master/masterData.ts).
import type {z} from 'zod';
import {prisma,Prisma} from '../Database/prisma.js';
import {HttpError} from '../Utilities/HttpError.js';
import {loadSnapshot} from './snapshot.js';
import * as R from './rules.js';
import type {Actor,Snapshot} from './types.js';
import type {categoryInput,itemInput,locationInput,vendorInput} from './validation.js';

type Tx=Prisma.TransactionClient;
const run=async(fn:(tx:Tx,s:Snapshot)=>Promise<{id:string}>)=>prisma.$transaction(async tx=>fn(tx,await loadSnapshot(tx)),{isolationLevel:Prisma.TransactionIsolationLevel.Serializable,timeout:20000});
const nextCode=(prefix:string,codes:string[])=>`${prefix}-${(Math.max(0,...codes.map(c=>Number(c.split('-').at(-1))||0))+1).toString().padStart(3,'0')}`;
const invalid=(errors:string[])=>{if(errors.length)throw HttpError.badRequest(errors[0],{errors})};

const has=(lines:{itemId:string}[],itemId:string)=>lines.some(l=>l.itemId===itemId);
export function itemBlockers(s:Snapshot,itemId:string){
 const item=s.items.find(i=>i.id===itemId);if(!item)return ['Item not found.'];
 const b:string[]=[],ids=(list:{id:string}[])=>list.map(x=>x.id).join(', ');
 const stock=item.batchTracked?s.batches.filter(x=>x.itemId===itemId).reduce((n,x)=>n+x.available,0):item.stockWithoutBatch??0;
 if(stock>0)b.push(`${stock} ${item.unit.toLowerCase()} recorded stock`);
 const ind=s.indents.filter(i=>['Draft','Submitted','Under Review','Approved','Partially Issued'].includes(i.status)&&has(i.items,itemId));if(ind.length)b.push(`open indents ${ids(ind)}`);
 const prs=s.prs.filter(p=>['Draft','Submitted','Under Review','Approved'].includes(p.status)&&has(p.items,itemId));if(prs.length)b.push(`open purchase requests ${ids(prs)}`);
 const pos=s.pos.filter(p=>has(p.items,itemId)&&(['Draft','Pending Approval','Approved'].includes(p.status)||(p.status==='Sent to Vendor'&&R.outstandingFor(p,s.grns,itemId)>0)));if(pos.length)b.push(`open purchase orders ${ids(pos)}`);
 const grns=s.grns.filter(g=>!['Posted','Rejected','Cancelled'].includes(g.status)&&has(g.lines,itemId));if(grns.length)b.push(`unposted GRNs ${ids(grns)}`);
 const iss=s.issues.filter(i=>i.status==='Draft'&&has(i.lines,itemId));if(iss.length)b.push(`draft issues ${ids(iss)}`);
 const ret=s.returns.filter(r=>(r.status==='Draft'||r.status==='Pending Verification')&&has(r.lines,itemId));if(ret.length)b.push(`open returns ${ids(ret)}`);
 const adj=s.adjustments.filter(a=>a.itemId===itemId&&(a.status==='Draft'||a.status==='Pending Approval'||(a.status==='Approved'&&!a.posted)));if(adj.length)b.push(`open adjustments ${ids(adj)}`);
 return b;
}
/** Units and tracking are locked once an item has stock history or any document reference. */
export const itemUsed=(s:Snapshot,itemId:string)=>s.movements.some(m=>m.itemId===itemId)||s.batches.some(b=>b.itemId===itemId)||s.indents.some(i=>has(i.items,itemId))||s.prs.some(p=>has(p.items,itemId))||s.pos.some(p=>has(p.items,itemId))||s.grns.some(g=>has(g.lines,itemId))||s.issues.some(i=>has(i.lines,itemId))||s.adjustments.some(a=>a.itemId===itemId)||(s.items.find(i=>i.id===itemId)?.stockWithoutBatch??0)>0;
const activeLinked=(s:Snapshot,name:string)=>s.items.filter(i=>i.category===name&&i.active!==false).map(i=>`${i.id} · ${i.name}`);

type ItemData=z.infer<typeof itemInput>;
type CategoryData=z.infer<typeof categoryInput>;
const itemColumns=(d:ItemData,actor:Actor)=>({name:d.name,category:d.category,itemType:d.type,manufacturer:d.manufacturer,description:d.description,unit:d.unit,minimumStock:d.minimum,reorderLevel:d.reorder,batchTracked:d.batchTracked,expiryTracked:d.expiryTracked,storageConditions:d.storage,hsnCode:d.hsn,purchaseUnit:d.purchaseUnit||null,isActive:d.active,remarks:d.remarks,updatedBy:actor.name});

export const items={
 save:(actor:Actor,code:string|undefined,d:ItemData)=>run(async(tx,s)=>{
  const existing=code?s.items.find(i=>i.id===code):undefined;
  if(code&&!existing)throw HttpError.notFound('Item');
  const e:string[]=[];
  if(s.items.some(i=>i.id!==existing?.id&&i.name.trim().toLowerCase()===d.name.toLowerCase()))e.push(`An item named ${d.name} already exists.`);
  const cat=s.categories.find(c=>c.name===d.category);
  if(!cat)e.push('Select an item category.');else if(!cat.active&&cat.name!==existing?.category)e.push('Only active categories can be selected.');
  if(d.reorder&&d.reorder<d.minimum)e.push('Reorder level cannot be below the minimum stock level.');
  if(d.expiryTracked&&!d.batchTracked)e.push('Expiry tracking requires batch tracking.');
  if(existing&&itemUsed(s,existing.id)&&(d.unit!==existing.unit||d.batchTracked!==existing.batchTracked||d.expiryTracked!==(existing.expiryTracked??existing.batchTracked)))e.push('Units and tracking are locked for this used item.');
  if(existing&&existing.active!==false&&!d.active){const b=itemBlockers(s,existing.id);if(b.length)e.push(`Deactivation is blocked: ${b.join('; ')}.`)}
  invalid(e);
  if(existing){await tx.csItem.update({where:{code:existing.id},data:itemColumns(d,actor)});return {id:existing.id}}
  const id=nextCode('ST',s.items.map(i=>i.id));
  await tx.csItem.create({data:{...itemColumns(d,actor),code:id,location:'Central Store',stockWithoutBatch:0,createdBy:actor.name}});
  return {id};
 }),
 setStatus:(actor:Actor,code:string,active:boolean)=>run(async(tx,s)=>{
  const item=s.items.find(i=>i.id===code);if(!item)throw HttpError.notFound('Item');
  if(!active){const b=itemBlockers(s,code);invalid(b.length?[`Deactivation is blocked: ${b.join('; ')}.`]:[])}
  else if(!s.categories.find(c=>c.name===item.category)?.active)throw HttpError.badRequest(`Reactivate category ${item.category} first.`);
  await tx.csItem.update({where:{code},data:{isActive:active,updatedBy:actor.name}});
  return {id:code};
 })
};

export const categories={
 save:(actor:Actor,code:string|undefined,d:CategoryData)=>run(async(tx,s)=>{
  const existing=code?s.categories.find(c=>c.id===code):undefined;
  if(code&&!existing)throw HttpError.notFound('Category');
  const e:string[]=[];
  if(s.categories.some(c=>c.id!==existing?.id&&c.name.trim().toLowerCase()===d.name.toLowerCase()))e.push(`A category named ${d.name} already exists.`);
  if(existing?.active&&!d.active){const b=activeLinked(s,existing.name);if(b.length)e.push(`Deactivation is blocked by active linked items: ${b.join(', ')}.`)}
  invalid(e);
  if(existing){
   // Renaming keeps item links: items reference the category by name.
   if(existing.name!==d.name)await tx.csItem.updateMany({where:{category:existing.name},data:{category:d.name,updatedBy:actor.name}});
   await tx.csCategory.update({where:{code:existing.id},data:{name:d.name,description:d.description,isActive:d.active,updatedBy:actor.name}});
   return {id:existing.id};
  }
  const id=nextCode('CAT',s.categories.map(c=>c.id));
  await tx.csCategory.create({data:{code:id,name:d.name,description:d.description,isActive:d.active,createdBy:actor.name,updatedBy:actor.name}});
  return {id};
 }),
 setStatus:(actor:Actor,code:string,active:boolean)=>run(async(tx,s)=>{
  const c=s.categories.find(x=>x.id===code);if(!c)throw HttpError.notFound('Category');
  if(!active){const b=activeLinked(s,c.name);invalid(b.length?[`Deactivation is blocked by active linked items: ${b.join(', ')}.`]:[])}
  await tx.csCategory.update({where:{code},data:{isActive:active,updatedBy:actor.name}});
  return {id:code};
 })
};

// ─── Vendors and store locations ────────────────────────────────────────────
type VendorData=z.infer<typeof vendorInput>;
type LocationData=z.infer<typeof locationInput>;
const vendorUsed=(s:Snapshot,name:string)=>s.pos.some(p=>p.vendor===name)||s.grns.some(g=>g.vendor===name);
export function vendorBlockers(s:Snapshot,name:string){
 const b:string[]=[];
 const pos=s.pos.filter(p=>p.vendor===name&&(['Draft','Pending Approval','Approved'].includes(p.status)||(p.status==='Sent to Vendor'&&p.items.some(l=>R.outstandingFor(p,s.grns,l.itemId)>0))));
 if(pos.length)b.push(`${pos.map(p=>p.id).join(', ')} not closed or with outstanding quantities`);
 const grns=s.grns.filter(g=>g.vendor===name&&!['Posted','Rejected','Cancelled'].includes(g.status));
 if(grns.length)b.push(`${grns.map(g=>g.id).join(', ')} pending verification or posting`);
 return b;
}
const locationKey=(code:string,name:string)=>`${code} · ${name}`;
const locationUsed=(s:Snapshot,code:string,name:string)=>s.items.some(i=>i.location===name)||s.batches.some(b=>b.location===name)||s.movements.some(m=>m.location===name)||s.grns.some(g=>g.location===locationKey(code,name)||g.lines.some(l=>l.storage===code))||s.adjustments.some(a=>a.location===name);
export function locationBlockers(s:Snapshot,code:string,name:string){
 const b:string[]=[];
 const stock=s.items.filter(i=>i.location===name).reduce((n,i)=>n+(i.batchTracked?s.batches.filter(x=>x.itemId===i.id).reduce((t,x)=>t+x.available,0):i.stockWithoutBatch??0),0);
 if(stock>0)b.push(`Stock is still recorded at ${name}`);
 const grns=s.grns.filter(g=>!['Posted','Rejected','Cancelled'].includes(g.status)&&(g.location===locationKey(code,name)||g.lines.some(l=>l.storage===code)));
 if(grns.length)b.push(`${grns.map(g=>g.id).join(', ')} pending verification or posting`);
 const adj=s.adjustments.filter(a=>a.location===name&&(a.status==='Draft'||a.status==='Pending Approval'||(a.status==='Approved'&&!a.posted)));
 if(adj.length)b.push(`open adjustments ${adj.map(a=>a.id).join(', ')}`);
 return b;
}
const vendorColumns=(d:VendorData,actor:Actor)=>({name:d.name,vendorType:d.type,description:d.description,contactPerson:d.contact,phone:d.phone,altPhone:d.altPhone,email:d.email,website:d.website,addressLine1:d.address1,addressLine2:d.address2,city:d.city,state:d.state,postalCode:d.postal,country:d.country,gstin:d.gstin,pan:d.pan,paymentTerms:d.paymentTerms,remarks:d.remarks,isActive:d.active,updatedBy:actor.name});
const locationColumns=(d:LocationData,actor:Actor)=>({name:d.name,locationType:d.type,description:d.description,building:d.building,floor:d.floor,room:d.room,notes:d.notes,storageConditions:d.storage,restrictions:d.restrictions,isActive:d.active,updatedBy:actor.name});

export const vendors={
 save:(actor:Actor,code:string|undefined,d:VendorData)=>run(async(tx,s)=>{
  const existing=code?s.vendors.find(v=>v.id===code):undefined;
  if(code&&!existing)throw HttpError.notFound('Vendor');
  const e:string[]=[];
  if(s.vendors.some(v=>v.id!==existing?.id&&v.name.trim().toLowerCase()===d.name.toLowerCase()))e.push(`A vendor named ${d.name} already exists.`);
  // Historical POs and GRNs show the vendor name, so a used name stays as recorded.
  if(existing&&d.name!==existing.name&&vendorUsed(s,existing.name))e.push('The vendor name is locked because POs or GRNs already use it.');
  if(existing?.active&&!d.active){const b=vendorBlockers(s,existing.name);if(b.length)e.push(`Deactivation is blocked: ${b.join('; ')}.`)}
  invalid(e);
  if(existing){await tx.csVendor.update({where:{code:existing.id},data:vendorColumns(d,actor)});return {id:existing.id}}
  const id=nextCode('VEN',s.vendors.map(v=>v.id));
  await tx.csVendor.create({data:{...vendorColumns(d,actor),code:id,createdBy:actor.name}});
  return {id};
 }),
 setStatus:(actor:Actor,code:string,active:boolean)=>run(async(tx,s)=>{
  const v=s.vendors.find(x=>x.id===code);if(!v)throw HttpError.notFound('Vendor');
  if(!active){const b=vendorBlockers(s,v.name);invalid(b.length?[`Deactivation is blocked: ${b.join('; ')}.`]:[])}
  await tx.csVendor.update({where:{code},data:{isActive:active,updatedBy:actor.name}});
  return {id:code};
 })
};
export const locations={
 save:(actor:Actor,code:string|undefined,d:LocationData)=>run(async(tx,s)=>{
  const existing=code?s.locations.find(l=>l.id===code):undefined;
  if(code&&!existing)throw HttpError.notFound('Store location');
  const e:string[]=[];
  if(s.locations.some(l=>l.id!==existing?.id&&l.name.trim().toLowerCase()===d.name.toLowerCase()))e.push(`A location named ${d.name} already exists.`);
  // Stock and documents reference the location by name, so a linked name cannot change.
  if(existing&&d.name!==existing.name&&locationUsed(s,existing.id,existing.name))e.push('The location name is locked because stock or transactions reference it.');
  if(existing?.active&&!d.active){const b=locationBlockers(s,existing.id,existing.name);if(b.length)e.push(`Deactivation is blocked: ${b.join('; ')}.`)}
  invalid(e);
  if(existing){await tx.csLocation.update({where:{code:existing.id},data:locationColumns(d,actor)});return {id:existing.id}}
  const id=nextCode('LOC',s.locations.map(l=>l.id));
  await tx.csLocation.create({data:{...locationColumns(d,actor),code:id,store:'Central Store',createdBy:actor.name}});
  return {id};
 }),
 setStatus:(actor:Actor,code:string,active:boolean)=>run(async(tx,s)=>{
  const l=s.locations.find(x=>x.id===code);if(!l)throw HttpError.notFound('Store location');
  if(!active){const b=locationBlockers(s,l.id,l.name);invalid(b.length?[`Deactivation is blocked: ${b.join('; ')}.`]:[])}
  await tx.csLocation.update({where:{code},data:{isActive:active,updatedBy:actor.name}});
  return {id:code};
 })
};
