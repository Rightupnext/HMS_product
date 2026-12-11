import {z} from 'zod';
import type {Snapshot,StoreItem,StockIssue,IssueReturn,PurchaseOrder} from './types.js';

export const reportKind=z.enum(['stock','grn','purchase','vendor','issue','ageing','consumption']);
export type ReportKind=z.infer<typeof reportKind>;
const text=z.string().max(200);
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v=>!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v,'Invalid calendar date');
const optionalDate=z.union([date,z.literal('')]);
const period={from:date,to:date};
const itemScope={store:text,category:text,itemId:text};
const schemas={
 stock:z.object({...itemScope,status:z.enum(['All','In Stock','Low Stock','Out of Stock']),asOf:date,opening:date}).strict(),
 grn:z.object({...period,store:text,supplier:text,grnNo:text,poNo:text,itemId:text,status:text,approval:text}).strict(),
 purchase:z.object({...period,supplier:text,poNo:text,category:text,status:text}).strict(),
 vendor:z.object({...period,supplier:text,category:text,status:text}).strict(),
 issue:z.object({...period,store:text,department:text,itemId:text,issueNo:text,issueType:z.literal('Department Indent'),status:text}).strict(),
 ageing:z.object({...itemScope,batch:text,range:text,expiryFrom:optionalDate,expiryTo:optionalDate,expiry:text,asOf:date}).strict(),
 consumption:z.object({...period,...itemScope,department:text}).strict()
};
export function parseReportFilters(kind:ReportKind,input:unknown,today:string){
 const f=schemas[kind].parse(input) as Record<string,string>;
 const ordered=(a:string,b:string)=>{if(f[a]&&f[b]&&f[a]>f[b])throw new z.ZodError([{code:'custom',path:[a],message:`${a} must be on or before ${b}.`}])};
 ordered('from','to');ordered('opening','asOf');ordered('expiryFrom','expiryTo');
 if(f.asOf&&f.asOf>today)throw new z.ZodError([{code:'custom',path:['asOf'],message:'As-of date cannot be in the future.'}]);
 return f;
}
type Filters=Record<string,string>;
type AgeingRow={key:string;itemId:string;name:string;batch:string;receipt?:string;receiptRef?:string;expiry?:string;available:number|null;age:number|null;bucket:string;expiryStatus:string;mapped:boolean};
const days=(a:string,b:string)=>Math.round((Date.parse(b)-Date.parse(a))/86400000);
const within=(at:string,from:string,to:string)=>(!from||at.slice(0,10)>=from)&&(!to||at.slice(0,10)<=to);
const contains=(value:string,query:string)=>value.toLowerCase().includes(query.trim().toLowerCase());
const confirmed=(i:StockIssue)=>['Issued','Partially Issued'].includes(i.status);
const accepted=(r:IssueReturn)=>['Accepted','Partially Accepted'].includes(r.status);
const approval=(p:PurchaseOrder)=>['Approved','Sent to Vendor'].includes(p.status)?'Approved':p.status==='Pending Approval'?'Pending approval':p.status;
const itemMatches=(i:StoreItem,f:Filters)=>(!f.store||i.location===f.store)&&(!f.category||f.category==='All categories'||i.category===f.category)&&(!f.itemId||['All items','All issued items','All PO items'].includes(f.itemId)||i.id===f.itemId);

/** Pure report calculations over one repeatable-read database snapshot. Source records retain every field. */
export function calculateReport(kind:ReportKind,s:Snapshot,f:Filters):unknown[]{
 const saleable=(i:StoreItem)=>i.batchTracked?s.batches.filter(b=>b.itemId===i.id&&b.location===f.store&&!b.blocked&&(!b.expiry||b.expiry>=s.today)).reduce((n,b)=>n+b.available,0):i.stockWithoutBatch??0;
 const stock=(filter:Filters)=>s.items.filter(i=>itemMatches(i,filter)).map(i=>{
  const moves=s.movements.filter(m=>m.itemId===i.id&&(m.location??'Central Store')===filter.store).sort((a,b)=>a.at.localeCompare(b.at)||a.no.localeCompare(b.no));
  const before=moves.filter(m=>m.at.slice(0,10)<filter.opening),sources=moves.filter(m=>within(m.at,filter.opening,filter.asOf));
  const opening=before.length?before.at(-1)!.balance:moves.length?moves[0].balance-moves[0].qtyIn+moves[0].qtyOut:saleable(i);
  const sum=(type:string,key:'qtyIn'|'qtyOut')=>sources.filter(m=>m.type===type).reduce((n,m)=>n+m[key],0);
  const received=sum('Stock Receipt (GRN)','qtyIn'),returned=sum('Issue Return','qtyIn'),issued=sum('Stock Issue','qtyOut'),adjustments=sum('Stock Adjustment','qtyIn')-sum('Stock Adjustment','qtyOut');
  const closing=opening+received+returned+adjustments-issued,available=filter.asOf===s.today?saleable(i):closing;
  const status=available<=0?'Out of Stock':available<i.minimum?'Low Stock':'In Stock';
  return {itemId:i.id,name:i.name,category:i.category,unit:i.unit.toLowerCase(),opening,received,returned,issued,adjustments,closing,available,status,sources};
 }).filter(r=>!filter.status||filter.status==='All'||r.status===filter.status);
 const purchases=()=>s.pos.filter(p=>within(p.date,f.from,f.to)&&(f.supplier==='All suppliers'||p.vendor===f.supplier)&&(!f.poNo||contains(p.id,f.poNo))&&(f.category==='All categories'||p.items.some(l=>s.items.some(i=>i.id===l.itemId&&i.category===f.category)))&&(f.status==='All statuses'||approval(p)===f.status));
 switch(kind){
  case 'stock':return stock(f);
  case 'grn':return s.grns.filter(g=>{
   const approvalStatus=g.status==='Posted'?'Approved / Posted':g.status==='Pending Approval'?'Pending approval':['Rejected','Cancelled'].includes(g.status)?g.status:'Not approved';
   return within(g.at,f.from,f.to)&&g.store===f.store&&(f.supplier==='All suppliers'||g.vendor===f.supplier)&&(!f.grnNo||contains(g.id,f.grnNo))&&(!f.poNo||contains(g.poId??'',f.poNo))&&(f.itemId==='All PO items'||g.lines.some(l=>l.itemId===f.itemId))&&(f.status==='All statuses'||g.status===f.status)&&(f.approval==='All approval statuses'||approvalStatus===f.approval);
  });
  case 'purchase':return purchases();
  case 'vendor':{
   const grouped=new Map<string,PurchaseOrder[]>();
   for(const p of purchases())grouped.set(p.vendor,[...(grouped.get(p.vendor)??[]),p]);
   return [...grouped].map(([vendor,pos])=>{
    let ordered=0,received=0,pending=0;
    for(const p of pos){let o=0,r=0;for(const l of p.items){o+=(l.ordered*l.unitPrice-l.discount)*(1+l.taxPct/100);const qty=s.grns.filter(g=>g.poId===p.id&&g.status==='Posted').flatMap(g=>g.lines).filter(g=>g.itemId===l.itemId).reduce((n,g)=>n+Math.max(0,(g.accepted??0)-g.free),0);r+=qty*l.unitPrice*(1+l.taxPct/100)}ordered+=o;received+=r;pending+=Math.max(0,o-r)}
    return {vendor,pos,ordered,received,pending,last:pos.map(p=>p.date).sort().at(-1)!};
   });
  }
  case 'issue':return s.issues.filter(i=>f.store==='Central Store'&&within(i.date,f.from,f.to)&&(f.department==='All departments'||i.department===f.department)&&(!f.issueNo||contains(i.id,f.issueNo))&&(f.status==='All statuses'||(f.status==='Confirmed issues'?confirmed(i):i.status===f.status))).flatMap(i=>i.lines.filter(l=>l.qty>0&&(f.itemId==='All issued items'||l.itemId===f.itemId)).map((l,n)=>({key:`${i.id}-${n}`,issue:i,itemId:l.itemId,batch:l.batch,qty:l.qty})));
  case 'ageing':{
   const bucket=(age:number)=>age<=30?'0–30 Days':age<=60?'31–60 Days':age<=90?'61–90 Days':age<=180?'91–180 Days':'More Than 180 Days';
   const expiryStatus=(expiry:string|undefined,qty:number|null)=>!expiry?'Not applicable':expiry<f.asOf?'Expired':qty===0?'Depleted':days(f.asOf,expiry)<=30?'Near Expiry':'Active';
   const rows=s.items.filter(i=>itemMatches(i,f)).flatMap((i):AgeingRow[]=>{
    if(!i.batchTracked)return [{key:i.id,itemId:i.id,name:i.name,batch:'Not batch-tracked',receipt:undefined,receiptRef:undefined,expiry:undefined,available:f.asOf===s.today?i.stockWithoutBatch??0:null,age:null,bucket:'Needs Review',expiryStatus:'Not applicable',mapped:false}];
    const known=s.batches.filter(b=>b.itemId===i.id&&b.location===f.store&&(!b.grnPosted||b.grnPosted<=f.asOf)).map(b=>{const age=b.grnPosted?days(b.grnPosted,f.asOf):null;return {key:i.id+b.id,itemId:i.id,name:i.name,batch:b.id,receipt:b.grnPosted||undefined,receiptRef:b.grn,expiry:b.expiry||undefined,available:f.asOf===s.today?b.available:null,age,bucket:age===null?'Needs Review':bucket(age),expiryStatus:expiryStatus(b.expiry,f.asOf===s.today?b.available:null),mapped:true}});
    const missing=s.movements.filter(m=>m.itemId===i.id&&(m.location??'Central Store')===f.store&&m.type==='Stock Receipt (GRN)'&&m.batch&&m.at.slice(0,10)<=f.asOf&&!known.some(k=>k.batch===m.batch));
    const unique=[...new Map(missing.map(m=>[m.batch,m])).values()];
    return [...known,...unique.map(m=>{const age=days(m.at.slice(0,10),f.asOf);return {key:i.id+m.batch,itemId:i.id,name:i.name,batch:m.batch!,receipt:m.at.slice(0,10),receiptRef:m.reference,expiry:m.expiry,available:null,age,bucket:bucket(age),expiryStatus:expiryStatus(m.expiry,null),mapped:false}})];
   });
   return rows.filter(r=>(!f.batch||contains(r.batch,f.batch))&&(f.range==='All + Needs Review'||r.bucket===f.range)&&(!f.expiryFrom||(r.expiry??'')>=f.expiryFrom)&&(!f.expiryTo||!!r.expiry&&r.expiry<=f.expiryTo)&&(f.expiry==='All statuses'||r.expiryStatus===f.expiry));
  }
  case 'consumption':{
   return stock({...f,opening:f.from,asOf:f.to,status:'All'}).map(r=>{
    const scope=(department:string)=>f.department==='All departments'||department===f.department;
    const issued=s.issues.filter(i=>confirmed(i)&&within(i.date,f.from,f.to)&&scope(i.department)).flatMap(i=>i.lines).filter(l=>l.itemId===r.itemId).reduce((n,l)=>n+l.qty,0);
    const returned=s.returns.filter(ret=>accepted(ret)&&within(ret.verifiedAt??ret.date,f.from,f.to)&&scope(ret.department)).flatMap(ret=>ret.lines).filter(l=>l.itemId===r.itemId).reduce((n,l)=>n+l.qty,0);
    const net=Math.max(0,issued-returned),average=Math.round(net/(days(f.from,f.to)+1)*3000)/100;
    return {itemId:r.itemId,name:r.name,unit:r.unit,opening:r.opening,received:r.received,issued,returned,net,closing:r.closing,average,sources:r.sources};
   }).filter(r=>r.issued||r.returned||r.received||r.sources.length);
  }
 }
}
