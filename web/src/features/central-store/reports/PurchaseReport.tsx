import {useServerReport,ReportQueryStatus,reportDataLabel} from './useServerReport';
import {useState} from 'react';
import {Button,Card,DatePicker,Empty,Input,Select,Space,Table} from 'antd';
import dayjs from 'dayjs';
import {fmtDate,storeCategories,storeToday} from '../storeData';
import {money,vendors,type PurchaseOrder} from '../purchase/purchaseData';
import {InfoPanel} from '../purchase/purchaseUi';
import type {PurchaseStore} from '../purchase/usePurchaseStore';
import {approvalLabel,defaultPurchaseFilters,deliveryStatus,poFigures,purchaseFilterText,purchaseNotes,purchaseRows,purchaseStatuses,purchaseTrend,type PurchaseFilters,type TrendRow} from './purchaseReports';
import type {ReportDoc} from './reportData';
import {GenerateActions,ReportSummary,SearchSort,TabButtons,usePage,useReportState} from './reportUi';
import type {StoreNav} from '../CentralStoreWorkspace';

export type PurchaseTab='summary'|'trend';
const sorts=['PO Number ↑','PO Number ↓','PO Date ↓','Purchase Order Value ↓'];
export const usePurchaseReport=()=>useReportState<PurchaseFilters>('purchase',defaultPurchaseFilters,sorts);
type State=ReturnType<typeof usePurchaseReport>;
export const purchaseMeta=(s:State,count:number)=>`${reportDataLabel()} · ${dayjs(s.applied.from).format('DD')}–${fmtDate(s.applied.to)} · ${count} ${count===1?'result':'results'} · Generated ${s.stamp}`;

export function PurchaseFilterBar({s,withPo=true}:{s:{draft:PurchaseFilters|Omit<PurchaseFilters,'poNo'>;set:(p:Partial<PurchaseFilters>)=>void};withPo?:boolean}){
 return <div className="cs-filter-grid cs-indent-filters">
  <div className="cs-field"><label htmlFor="cs-pu-range">Date Range</label><DatePicker.RangePicker inputReadOnly placement="bottomLeft" id={{start:'cs-pu-range'}} format="DD MMM YYYY" allowClear={false} value={[dayjs(s.draft.from),dayjs(s.draft.to)]} disabledDate={d=>d.format('YYYY-MM-DD')>storeToday} onChange={v=>v?.[0]&&v[1]&&s.set({from:v[0].format('YYYY-MM-DD'),to:v[1].format('YYYY-MM-DD')})}/></div>
  <div className="cs-field"><label htmlFor="cs-pu-supplier">Supplier</label><Select showSearch optionFilterProp="label" id="cs-pu-supplier" value={s.draft.supplier} onChange={supplier=>s.set({supplier})} options={['All suppliers',...vendors].map(value=>({value,label:value}))}/></div>
  {withPo&&<div className="cs-field"><label htmlFor="cs-pu-po">Purchase Order Number</label><Input id="cs-pu-po" allowClear placeholder="All POs" value={(s.draft as PurchaseFilters).poNo} onChange={e=>s.set({poNo:e.target.value})}/></div>}
  <div className="cs-field"><label htmlFor="cs-pu-cat">Item Category</label><Select showSearch optionFilterProp="label" id="cs-pu-cat" value={s.draft.category} onChange={category=>s.set({category})} options={['All categories',...storeCategories].map(value=>({value,label:value}))}/></div>
  <div className={`cs-field ${withPo?'cs-span-all':''}`}><label htmlFor="cs-pu-status">Purchase Order Status</label><Select showSearch optionFilterProp="label" id="cs-pu-status" value={s.draft.status} onChange={status=>s.set({status})} options={['All statuses',...purchaseStatuses].map(value=>({value,label:value}))}/></div>
 </div>;
}

export default function PurchaseReport({tab,store,go}:{tab:PurchaseTab;store:PurchaseStore;go:StoreNav}){
 const s=usePurchaseReport(),[error,setError]=useState('');
 const fig=(p:PurchaseOrder)=>poFigures(p,store.grns);
 const remote=useServerReport('purchase',s.applied,s.stamp,()=>purchaseRows(store.pos,s.applied));
 const rows=remote.rows.filter(p=>s.matches(`${p.id} ${p.vendor} ${p.linkedPr??''} ${approvalLabel(p)}`)).sort((a,b)=>s.sort==='PO Number ↓'?b.id.localeCompare(a.id):s.sort==='PO Date ↓'?b.date.localeCompare(a.date):s.sort==='Purchase Order Value ↓'?fig(b).ordered-fig(a).ordered:a.id.localeCompare(b.id));
 const trend=purchaseTrend(rows,store.grns);
 const page=usePage(rows),trendPage=usePage(trend);
 const notes=purchaseNotes(rows,store.grns);
 const count=tab==='summary'?rows.length:trend.length;
 const generate=()=>{if(s.draft.from>s.draft.to){setError('The start date must be on or before the end date.');return}setError('');s.generate(s.draft)};
 const doc:ReportDoc=tab==='summary'?{key:'purchase',title:'Purchase Report',meta:purchaseMeta(s,count),filters:purchaseFilterText(s.applied),
  columns:[['po','PO Number'],['date','PO Date'],['supplier','Supplier'],['ordered','Ordered Quantity'],['received','Received Quantity'],['pending','Pending Quantity'],['value','Purchase Order Value'],['delivery','Delivery Status'],['approval','Approval Status']].map(([key,title])=>({key,title})),
  rows:rows.map(p=>{const f=fig(p);return {po:p.id,date:fmtDate(p.date),supplier:p.vendor,ordered:f.orderedQty,received:f.receivedQty,pending:f.pendingQty,value:money(f.ordered),delivery:deliveryStatus(p,store.grns),approval:approvalLabel(p)}}),notes}
  :{key:'purchase-trend',title:'Purchase Trend Analysis',meta:purchaseMeta(s,count),filters:purchaseFilterText(s.applied),columns:[['date','PO Date'],['count','Purchase Orders'],['ordered','Ordered Value'],['received',`Received Value as of ${dayjs(s.applied.to).format('DD MMM')}`],['pending','Pending Value']].map(([key,title])=>({key,title})),
  rows:trend.map(t=>({date:t.label,count:t.pos.length,ordered:money(t.ordered),received:money(t.received),pending:money(t.pending)})),notes:[trendNote]};
 const openDay=(t:TrendRow)=>{s.set({from:t.key,to:t.key});s.generate({...s.draft,from:t.key,to:t.key});go({view:'report-purchase',reportTab:'summary'})};
 return <div className="cs-stack"><ReportQueryStatus state={remote}/>
  <TabButtons tabs={[['summary','Purchase Summary'],['trend','Purchase Trend']]} value={tab} onChange={t=>go({view:'report-purchase',reportTab:t})}/>
  <Card className="cs-card"><PurchaseFilterBar s={s}/>{error&&<p className="cs-caption cs-error-text cs-form-row">{error}</p>}<GenerateActions onGenerate={generate} onReset={()=>{s.reset();setError('')}}/></Card>
  <ReportSummary busy={remote.loading||!!remote.error} meta={purchaseMeta(s,count)} filters={purchaseFilterText(s.applied)} onOutput={()=>go({view:'report-output',report:doc,reportBack:{view:'report-purchase',reportTab:tab}})}/>
  {tab==='summary'?<>
   <SearchSort query={s.query} onQuery={s.setQuery} sort={s.sort} onSort={s.setSort} options={sorts}/>
   <Card className="cs-card">
    <Table className="cs-table" rowKey="id" dataSource={page.rows} pagination={false} scroll={{x:1200}} locale={{emptyText:<Empty description="No purchase orders match the applied filters."/>}} columns={[
     {title:'PO Number',render:(_:unknown,p:PurchaseOrder)=><Button type="link" className="cs-underline" onClick={()=>go({view:'report-po-details',poId:p.id})}>{p.id}</Button>},
     {title:'PO Date',render:(_:unknown,p:PurchaseOrder)=>fmtDate(p.date)},
     {title:'Supplier',dataIndex:'vendor'},
     {title:'Ordered Quantity',render:(_:unknown,p:PurchaseOrder)=>fig(p).orderedQty},
     {title:'Received Quantity',render:(_:unknown,p:PurchaseOrder)=>fig(p).receivedQty},
     {title:'Pending Quantity',render:(_:unknown,p:PurchaseOrder)=>fig(p).pendingQty},
     {title:'Purchase Order Value',render:(_:unknown,p:PurchaseOrder)=>money(fig(p).ordered)},
     {title:'Delivery Status',render:(_:unknown,p:PurchaseOrder)=>deliveryStatus(p,store.grns)},
     {title:'Approval Status',render:(_:unknown,p:PurchaseOrder)=>approvalLabel(p)}
    ]}/>
    {page.pager}
    <div className="cs-notes">{notes.map(n=><p key={n}>{n}</p>)}<p>Select an underlined record to view read-only details.</p></div>
   </Card>
  </>:<>
   <InfoPanel title="Analysis Coverage" rows={[['Available history',trend.length>1?`${trend.length} PO dates are present; compare commitments day to day within the selected range.`:trend.length===1?`Purchase trend unavailable: ${trend[0].pos.length===1?'one dated purchase order':'one PO date'} cannot establish an increasing or declining trend. Expand the date range when more records are available.`:'No purchase orders in the selected range.']]}/>
   <Card className="cs-card">
    <Table className="cs-table" rowKey="key" dataSource={trendPage.rows} pagination={false} scroll={{x:820}} locale={{emptyText:<Empty description="No purchase orders match the applied filters."/>}} columns={[
     {title:'PO Date',render:(_:unknown,t:TrendRow)=><Button type="link" className="cs-underline" onClick={()=>openDay(t)}>{t.label}</Button>},
     {title:'Purchase Orders',render:(_:unknown,t:TrendRow)=>t.pos.length},
     {title:'Ordered Value',render:(_:unknown,t:TrendRow)=>money(t.ordered)},
     {title:`Received Value as of ${dayjs(s.applied.to).format('DD MMM')}`,render:(_:unknown,t:TrendRow)=>money(t.received)},
     {title:'Pending Value',render:(_:unknown,t:TrendRow)=>money(t.pending)}
    ]}/>
    {trendPage.pager}
    <div className="cs-notes"><p>{trendNote}</p></div>
   </Card>
   <Space wrap><Button onClick={()=>go({view:'report-purchase',reportTab:'summary'})}>Back to Purchase Report</Button></Space>
  </>}
 </div>
}
const trendNote='Ordered value is grouped by PO date. Received value is based on posted acceptance for the selected PO cohort, not proof of invoice approval or payment.';
