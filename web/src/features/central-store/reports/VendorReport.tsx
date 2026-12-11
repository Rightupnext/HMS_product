import {useServerReport,ReportQueryStatus,reportDataLabel} from './useServerReport';
import {useState} from 'react';
import {Button,Card,Empty,Space,Table} from 'antd';
import dayjs from 'dayjs';
import {fmtDate} from '../storeData';
import {money} from '../purchase/purchaseData';
import type {PurchaseStore} from '../purchase/usePurchaseStore';
import {defaultVendorFilters,vendorFilterText,vendorRows,type VendorFilters,type VendorRow} from './purchaseReports';
import type {ReportDoc} from './reportData';
import {BarChart,GenerateActions,ReportSummary,SearchSort,TabButtons,usePage,useReportState} from './reportUi';
import {PurchaseFilterBar} from './PurchaseReport';
import type {StoreNav} from '../CentralStoreWorkspace';

export type VendorTab='summary'|'comparison';
const sorts=['Vendor Name ↑','Vendor Name ↓','Ordered Value ↓','Pending Value ↓'];
export const useVendorReport=()=>useReportState<VendorFilters>('vendor',defaultVendorFilters,sorts);
export const vendorMeta=(s:ReturnType<typeof useVendorReport>,count:number)=>`${reportDataLabel()} · ${dayjs(s.applied.from).format('DD')}–${fmtDate(s.applied.to)} · ${count} ${count===1?'result':'results'} · Generated ${s.stamp}`;
const short=(v:string)=>v.split(' ')[0];

export default function VendorReport({tab,store,go}:{tab:VendorTab;store:PurchaseStore;go:StoreNav}){
 const s=useVendorReport(),[error,setError]=useState('');
 const remote=useServerReport('vendor',s.applied,s.stamp,()=>vendorRows(store.pos,store.grns,s.applied));
 const rows=remote.rows.filter(r=>s.matches(r.vendor)).sort((a,b)=>s.sort==='Vendor Name ↓'?b.vendor.localeCompare(a.vendor):s.sort==='Ordered Value ↓'?b.ordered-a.ordered:s.sort==='Pending Value ↓'?b.pending-a.pending:a.vendor.localeCompare(b.vendor));
 const page=usePage(rows);
 const one=rows.length===1;
 const summaryNote=`Received value is based on posted acceptance, not order placement. ${one?'One vendor matches these filters; comparison is limited to the available selected data.':`${rows.length} vendors match these filters.`} This is purchase activity, not a supplier performance rating.`;
 const comparisonNote=one?'One vendor matches the selected source. These bars compare its ordered and received values; a multi-vendor comparison becomes available when more vendor records match. Same value basis as Purchase Report.':'Bars compare each vendor\'s ordered and received values on one rupee scale. Same value basis as Purchase Report.';
 const source=`Source: Same ${rows.flatMap(r=>r.pos.map(p=>p.id)).join(', ')||'—'} and ${store.grns.filter(g=>g.status==='Posted'&&rows.some(r=>r.pos.some(p=>p.id===g.poId))).map(g=>g.id).join(', ')||'no posted GRN'} source as Purchase Report.`;
 const generate=()=>{if(s.draft.from>s.draft.to){setError('The start date must be on or before the end date.');return}setError('');s.generate(s.draft)};
 const doc:ReportDoc={key:'vendor-'+tab,title:tab==='summary'?'Vendor-wise Purchase Report':'Vendor Purchase Comparison',meta:vendorMeta(s,rows.length),filters:vendorFilterText(s.applied),
  columns:(tab==='summary'?[['vendor','Vendor Name'],['count','Total Purchase Orders'],['ordered','Ordered Value'],['received','Received Value'],['pending','Pending Value'],['last','Last Purchase Date']]:[['vendor','Vendor'],['ordered','Ordered Value'],['received','Received Value'],['pending','Pending Value'],['count','PO Count']]).map(([key,title])=>({key,title})),
  rows:rows.map(r=>({vendor:r.vendor,count:r.pos.length,ordered:money(r.ordered),received:money(r.received),pending:money(r.pending),last:fmtDate(r.last)})),notes:[tab==='summary'?summaryNote:comparisonNote,source]};
 const vendorLink=(r:VendorRow)=><Button type="link" className="cs-underline" onClick={()=>go({view:'report-vendor-details',vendor:r.vendor})}>{r.vendor}</Button>;
 return <div className="cs-stack"><ReportQueryStatus state={remote}/>
  <TabButtons tabs={[['summary','Vendor Summary'],['comparison','Vendor Comparison']]} value={tab} onChange={t=>go({view:'report-vendor',reportTab:t})}/>
  <Card className="cs-card"><PurchaseFilterBar s={s} withPo={false}/>{error&&<p className="cs-caption cs-error-text cs-form-row">{error}</p>}<GenerateActions onGenerate={generate} onReset={()=>{s.reset();setError('')}}/></Card>
  <ReportSummary busy={remote.loading||!!remote.error} meta={vendorMeta(s,rows.length)} filters={vendorFilterText(s.applied)} onOutput={()=>go({view:'report-output',report:doc,reportBack:{view:'report-vendor',reportTab:tab}})}/>
  {tab==='summary'&&<SearchSort query={s.query} onQuery={s.setQuery} sort={s.sort} onSort={s.setSort} options={sorts}/>}
  {tab==='comparison'&&rows.length>0&&<BarChart title="Selected vendor · recorded purchase values (₹)" scaleLabel={String(Math.round(Math.max(...rows.map(r=>r.ordered))))} bars={rows.flatMap(r=>[{label:`Ordered · ${short(r.vendor)}`,value:r.ordered,text:money(r.ordered)},{label:`Received · ${short(r.vendor)}`,value:r.received,text:money(r.received)}])}/>}
  <Card className="cs-card">
   <Table className="cs-table" rowKey="vendor" dataSource={page.rows} pagination={false} scroll={{x:900}} locale={{emptyText:<Empty description="No vendors match the applied filters."/>}} columns={tab==='summary'?[
    {title:'Vendor Name',render:(_:unknown,r:VendorRow)=>vendorLink(r)},
    {title:'Total Purchase Orders',render:(_:unknown,r:VendorRow)=>r.pos.length},
    {title:'Ordered Value',render:(_:unknown,r:VendorRow)=>money(r.ordered)},
    {title:'Received Value',render:(_:unknown,r:VendorRow)=>money(r.received)},
    {title:'Pending Value',render:(_:unknown,r:VendorRow)=>money(r.pending)},
    {title:'Last Purchase Date',render:(_:unknown,r:VendorRow)=>fmtDate(r.last)}
   ]:[
    {title:'Vendor',render:(_:unknown,r:VendorRow)=>vendorLink(r)},
    {title:'Ordered Value',render:(_:unknown,r:VendorRow)=>money(r.ordered)},
    {title:'Received Value',render:(_:unknown,r:VendorRow)=>money(r.received)},
    {title:'Pending Value',render:(_:unknown,r:VendorRow)=>money(r.pending)},
    {title:'PO Count',render:(_:unknown,r:VendorRow)=>r.pos.length}
   ]}/>
   {page.pager}
   <div className="cs-notes"><p>{tab==='summary'?summaryNote:comparisonNote}</p><p>{source}{tab==='summary'?' Select an underlined record to view read-only details.':''}</p></div>
  </Card>
  {tab==='comparison'&&<Space wrap><Button onClick={()=>go({view:'report-vendor',reportTab:'summary'})}>Back to Vendor-wise Purchase Report</Button></Space>}
 </div>
}
