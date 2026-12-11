import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {calculateReport,parseReportFilters,type ReportKind} from '../src/CentralStore/reports.js';
import type {Snapshot} from '../src/CentralStore/types.js';

const seed=JSON.parse(readFileSync(new URL('../prisma/central-store-seed.json',import.meta.url),'utf8')) as Snapshot;
seed.today='2026-10-28';
const period={from:'2026-10-01',to:seed.today};
const scope={store:'Central Store',category:'All categories',itemId:'All items'};
const filters:Record<ReportKind,Record<string,string>>={
 stock:{...scope,status:'All',asOf:seed.today,opening:period.from},
 grn:{...period,store:'Central Store',supplier:'All suppliers',grnNo:'',poNo:'',itemId:'All PO items',status:'All statuses',approval:'All approval statuses'},
 purchase:{...period,supplier:'All suppliers',poNo:'',category:'All categories',status:'All statuses'},
 vendor:{...period,supplier:'All suppliers',category:'All categories',status:'All statuses'},
 issue:{...period,store:'Central Store',department:'All departments',itemId:'All issued items',issueNo:'',issueType:'Department Indent',status:'Confirmed issues'},
 ageing:{...scope,batch:'',range:'All + Needs Review',expiryFrom:'',expiryTo:'',expiry:'All statuses',asOf:seed.today},
 consumption:{...period,...scope,department:'All departments'}
};
const rows=(kind:ReportKind,s=seed,f=filters[kind])=>calculateReport(kind,s,parseReportFilters(kind,f,s.today)) as Record<string,any>[];

for(const kind of Object.keys(filters) as ReportKind[])test(`${kind}: populated results and read-only source records`,()=>{
 const before=JSON.stringify(seed),result=rows(kind);
 assert.ok(result.length>0);assert.equal(JSON.stringify(seed),before);
});
test('stock: opening, receipt, issue, return, adjustment and closing reconcile',()=>{
 const s=structuredClone(seed),item=s.items[0];
 s.movements=[
  {id:'1',no:'1',itemId:item.id,at:'2026-09-30T09:00',type:'Stock Receipt (GRN)',reference:'old',qtyIn:50,qtyOut:0,balance:50,by:'staff',source:'',remarks:'',location:'Central Store'},
  {id:'2',no:'2',itemId:item.id,at:'2026-10-01T09:00',type:'Stock Receipt (GRN)',reference:'receipt',qtyIn:20,qtyOut:0,balance:70,by:'staff',source:'',remarks:'',location:'Central Store'},
  {id:'3',no:'3',itemId:item.id,at:'2026-10-02T09:00',type:'Stock Issue',reference:'issue',qtyIn:0,qtyOut:10,balance:60,by:'staff',source:'',remarks:'',location:'Central Store'},
  {id:'4',no:'4',itemId:item.id,at:'2026-10-03T09:00',type:'Issue Return',reference:'return',qtyIn:2,qtyOut:0,balance:62,by:'staff',source:'',remarks:'',location:'Central Store'},
  {id:'5',no:'5',itemId:item.id,at:'2026-10-04T09:00',type:'Stock Adjustment',reference:'adjustment',qtyIn:0,qtyOut:3,balance:59,by:'staff',source:'',remarks:'',location:'Central Store'}
 ];
 const [r]=rows('stock',s,{...filters.stock,itemId:item.id,asOf:'2026-10-04'});
 assert.deepEqual([r.opening,r.received,r.issued,r.returned,r.adjustments,r.closing,r.available],[50,20,10,2,-3,59,59]);
 assert.deepEqual(r.sources,s.movements.slice(1));
});
test('stock filters match category, item, store and status',()=>{
 const [first]=rows('stock');
 assert.equal(rows('stock',seed,{...filters.stock,itemId:first.itemId,category:first.category,status:first.status}).length,1);
 assert.equal(rows('stock',seed,{...filters.stock,store:'Other store'}).length,0);
});
test('GRN and purchase rows preserve every header, line and activity field',()=>{
 for(const g of rows('grn'))assert.deepEqual(g,seed.grns.find(x=>x.id===g.id));
 for(const p of rows('purchase'))assert.deepEqual(p,seed.pos.find(x=>x.id===p.id));
});
test('issue rows only include confirmed documents and preserve full source lines',()=>{
 for(const r of rows('issue')){assert.ok(['Issued','Partially Issued'].includes(r.issue.status));assert.deepEqual(r.issue,seed.issues.find(x=>x.id===r.issue.id))}
 assert.equal(rows('issue',seed,{...filters.issue,department:'Missing department'}).length,0);
 assert.equal(rows('issue',seed,{...filters.issue,store:'Other store'}).length,0);
});
test('vendor quantities are valued using posted paid acceptance only',()=>{
 const before=rows('vendor'),s=structuredClone(seed);
 for(const g of s.grns.filter(g=>g.status!=='Posted'))for(const l of g.lines)l.accepted=999999;
 assert.deepEqual(rows('vendor',s),before);
});
test('historical ageing excludes future receipts and marks historical balances unknown',()=>{
 const f={...filters.ageing,asOf:'2026-10-01'};
 for(const r of rows('ageing',seed,f)){assert.equal(r.available,null);assert.ok(!r.receipt||r.receipt<=f.asOf)}
});
test('consumption ignores draft issues and unaccepted returns',()=>{
 const before=rows('consumption'),s=structuredClone(seed);
 for(const i of s.issues.filter(i=>!['Issued','Partially Issued'].includes(i.status)))for(const l of i.lines)l.qty=999999;
 for(const r of s.returns.filter(r=>!['Accepted','Partially Accepted'].includes(r.status)))for(const l of r.lines)l.qty=999999;
 assert.deepEqual(rows('consumption',s),before);
 for(const r of before)assert.equal(r.average,Math.round(r.net/28*3000)/100);
});
test('invalid dates, reversed periods, future as-of and unexpected fields are rejected',()=>{
 for(const patch of [{from:'2026-02-30'},{from:'2026-11-01'},{to:['2026-10-28']},{sql:'DROP TABLE cs_items'}])assert.throws(()=>parseReportFilters('purchase',{...filters.purchase,...patch},seed.today));
 assert.throws(()=>parseReportFilters('stock',{...filters.stock,asOf:'2026-10-29'},seed.today));
 assert.throws(()=>parseReportFilters('ageing',{...filters.ageing,expiryFrom:'2027-01-01',expiryTo:'2026-01-01'},seed.today));
});
