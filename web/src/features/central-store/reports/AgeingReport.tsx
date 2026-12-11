import {useServerReport,ReportQueryStatus,reportDataLabel} from './useServerReport';
import {Button,Card,DatePicker,Empty,Input,Select,Space,Table} from 'antd';
import dayjs from 'dayjs';
import {fmtDate,storeCategories,storeItems,storeLocations,storeToday} from '../storeData';
import {InfoPanel} from '../purchase/purchaseUi';
import {ageRanges,ageingFilterText,ageingNotes,ageingRows,availableText,daysToExpiry,defaultAgeingFilters,distribution,expiryStatuses,type AgeingFilters,type AgeingRow} from './issueAgeingReports';
import {unitOf,type ReportDoc} from './reportData';
import {BarChart,GenerateActions,ReportSummary,SearchSort,TabButtons,usePage,useReportState} from './reportUi';
import type {StoreNav} from '../CentralStoreWorkspace';

export type AgeingTab='summary'|'distribution'|'risk';
const sorts=['Item Code ↑','Item Code ↓','Stock Age ↓','Expiry Date ↑'];
export const useAgeingReport=()=>useReportState<AgeingFilters>('ageing',defaultAgeingFilters,sorts);
export const ageingMeta=(s:ReturnType<typeof useAgeingReport>,count:number)=>`${reportDataLabel()} · As of ${fmtDate(s.applied.asOf)} · ${count} ${count===1?'result':'results'} · Generated ${s.stamp}`;
const riskNote=(asOf:string)=>`As of ${fmtDate(asOf)}. Recorded near-expiry alerts follow the configured warning policy. Quantity / value at risk cannot be calculated where batch balances are missing. Expired or non-saleable stock must not be issued.`;
const distNote=(rows:AgeingRow[])=>{const known=rows.filter(r=>r.age!=null&&r.available!=null).map(r=>r.batch),gaps=rows.filter(r=>r.age==null||r.available==null).map(r=>r.batch==='Not batch-tracked'?r.itemId:r.batch);return `${known.length?`Only ${known.join(', ')} can be assigned to an age bucket with a verified quantity.`:'No batch has both a verified receipt date and quantity.'}${gaps.length?` ${gaps.join(', ')} ${gaps.length===1?'has':'have'} a missing receipt date or quantity.`:''} Unknown buckets must not be displayed as zero.`};

export default function AgeingReport({tab,go}:{tab:AgeingTab;go:StoreNav}){
 const s=useAgeingReport(),{draft,set}=s;
 const remote=useServerReport('ageing',s.applied,s.stamp,()=>ageingRows(s.applied));
 const all=remote.rows.filter(r=>s.matches(`${r.itemId} ${r.name} ${r.batch} ${r.bucket} ${r.expiryStatus}`)).sort((a,b)=>s.sort==='Item Code ↓'?b.itemId.localeCompare(a.itemId):s.sort==='Stock Age ↓'?(b.age??-1)-(a.age??-1):s.sort==='Expiry Date ↑'?(a.expiry??'9999').localeCompare(b.expiry??'9999'):a.itemId.localeCompare(b.itemId)||a.batch.localeCompare(b.batch));
 const risk=all.filter(r=>r.expiryStatus==='Near Expiry'||r.expiryStatus==='Expired').sort((a,b)=>(a.expiry??'').localeCompare(b.expiry??''));
 const dist=distribution(all),notes=ageingNotes(all,s.applied.asOf);
 const page=usePage(all),distPage=usePage(dist),riskPage=usePage(risk);
 const count=tab==='summary'?all.length:tab==='distribution'?dist.length:risk.length;
 const knownUnits=new Set(dist.flatMap(d=>d.verified.map(r=>unitOf(r.itemId))));
 const singleUnit=knownUnits.size===1?[...knownUnits][0]:undefined;
 const doc:ReportDoc=tab==='summary'?{key:'ageing',title:'Stock Ageing Report',meta:ageingMeta(s,count),filters:ageingFilterText(s.applied),
  columns:[['code','Item Code'],['name','Item Name'],['batch','Batch Number'],['receipt','Receipt Date'],['expiry','Expiry Date'],['available','Available Quantity'],['age','Stock Age in Days'],['bucket','Ageing Bucket'],['status','Expiry Status']].map(([key,title])=>({key,title})),
  rows:all.map(r=>({code:r.itemId,name:r.name,batch:r.batch,receipt:r.receipt?fmtDate(r.receipt):'Unavailable',expiry:r.expiry?fmtDate(r.expiry):'Not applicable',available:availableText(r),age:r.age??'Unavailable',bucket:r.bucket,status:r.expiryStatus})),notes}
  :tab==='distribution'?{key:'ageing-dist',title:'Stock Ageing Distribution',meta:ageingMeta(s,count),filters:ageingFilterText(s.applied),columns:[['bucket','Ageing Bucket'],['qty','Verified Available Quantity'],['coverage','Coverage']].map(([key,title])=>({key,title})),rows:dist.map(d=>({bucket:d.bucket,qty:d.qty,coverage:d.coverage})),notes:[distNote(all)]}
  :{key:'ageing-risk',title:'Stock Expiry Risk',meta:ageingMeta(s,count),filters:ageingFilterText(s.applied),columns:[['line','Item / Batch'],['expiry','Expiry Date'],['days','Days to Expiry'],['available','Available Quantity'],['status','Expiry Status']].map(([key,title])=>({key,title})),
  rows:risk.map(r=>({line:`${r.name} / ${r.batch}`,expiry:r.expiry?fmtDate(r.expiry):'—',days:daysToExpiry(r,s.applied.asOf)??'—',available:availableText(r),status:r.expiryStatus})),notes:[riskNote(s.applied.asOf)]};
 const byBucket=(bucket:string)=>{s.set({range:bucket});s.generate({...s.applied,range:bucket});go({view:'report-ageing',reportTab:'summary'})};
 const itemLink=(r:AgeingRow,label=r.itemId)=><Button type="link" className="cs-underline" onClick={()=>go({view:'report-ageing-item',itemId:r.itemId})}>{label}</Button>;
 return <div className="cs-stack"><ReportQueryStatus state={remote}/>
  <TabButtons tabs={[['summary','Ageing Summary'],['distribution','Ageing Distribution'],['risk','Expiry Risk']]} value={tab} onChange={t=>go({view:'report-ageing',reportTab:t})}/>
  <Card className="cs-card">
   <div className="cs-filter-grid cs-indent-filters">
    <div className="cs-field"><label htmlFor="cs-ag-store">Store</label><Select showSearch optionFilterProp="label" id="cs-ag-store" value={draft.store} onChange={store=>set({store})} options={storeLocations.map(value=>({value,label:value}))}/></div>
    <div className="cs-field"><label htmlFor="cs-ag-cat">Item Category</label><Select showSearch optionFilterProp="label" id="cs-ag-cat" value={draft.category} onChange={category=>set({category,itemId:'All items'})} options={['All categories',...storeCategories].map(value=>({value,label:value}))}/></div>
    <div className="cs-field"><label htmlFor="cs-ag-item">Item</label><Select optionFilterProp="label" id="cs-ag-item" showSearch={{optionFilterProp:'label'}} value={draft.itemId} onChange={itemId=>set({itemId})} options={[{value:'All items',label:'All items'},...storeItems.filter(i=>draft.category==='All categories'||i.category===draft.category).map(i=>({value:i.id,label:`${i.name} / ${i.id}`}))]}/></div>
    <div className="cs-field"><label htmlFor="cs-ag-batch">Batch Number</label><Input id="cs-ag-batch" allowClear placeholder="All batches" value={draft.batch} onChange={e=>set({batch:e.target.value})}/></div>
    <div className="cs-field"><label htmlFor="cs-ag-range">Stock Ageing Range</label><Select showSearch optionFilterProp="label" id="cs-ag-range" value={draft.range} onChange={range=>set({range})} options={ageRanges.map(value=>({value,label:value}))}/></div>
    <div className="cs-field"><label htmlFor="cs-ag-exp">Expiry Date Range</label><DatePicker.RangePicker inputReadOnly placement="bottomLeft" id={{start:'cs-ag-exp'}} format="DD MMM YYYY" placeholder={['All expiry dates','']} value={draft.expiryFrom&&draft.expiryTo?[dayjs(draft.expiryFrom),dayjs(draft.expiryTo)]:null} onChange={v=>set({expiryFrom:v?.[0]?.format('YYYY-MM-DD')??'',expiryTo:v?.[1]?.format('YYYY-MM-DD')??''})}/></div>
    <div className="cs-field"><label htmlFor="cs-ag-status">Expiry Status</label><Select showSearch optionFilterProp="label" id="cs-ag-status" value={draft.expiry} onChange={expiry=>set({expiry})} options={expiryStatuses.map(value=>({value,label:value}))}/></div>
    <div className="cs-field"><label htmlFor="cs-ag-asof">As-of Date</label><DatePicker inputReadOnly placement="bottomLeft" id="cs-ag-asof" format="DD MMM YYYY" allowClear={false} value={dayjs(draft.asOf)} disabledDate={d=>d.format('YYYY-MM-DD')>storeToday} onChange={d=>d&&set({asOf:d.format('YYYY-MM-DD')})}/></div>
   </div>
   <GenerateActions onGenerate={()=>s.generate(draft)} onReset={s.reset}/>
  </Card>
  <ReportSummary busy={remote.loading||!!remote.error} meta={ageingMeta(s,count)} filters={ageingFilterText(s.applied)} onOutput={()=>go({view:'report-output',report:doc,reportBack:{view:'report-ageing',reportTab:tab}})}/>
  {tab==='summary'&&<>
   <SearchSort query={s.query} onQuery={s.setQuery} sort={s.sort} onSort={s.setSort} options={sorts}/>
   <Card className="cs-card">
    <Table className="cs-table" rowKey="key" dataSource={page.rows} pagination={false} scroll={{x:1200}} locale={{emptyText:<Empty description="No batches match the applied filters."/>}} columns={[
     {title:'Item Code',render:(_:unknown,r:AgeingRow)=>itemLink(r)},
     {title:'Item Name',dataIndex:'name'},
     {title:'Batch Number',dataIndex:'batch'},
     {title:'Receipt Date',render:(_:unknown,r:AgeingRow)=>r.receipt?fmtDate(r.receipt):'Unavailable'},
     {title:'Expiry Date',render:(_:unknown,r:AgeingRow)=>r.expiry?fmtDate(r.expiry):'Not applicable'},
     {title:'Available Quantity',render:(_:unknown,r:AgeingRow)=>availableText(r)},
     {title:'Stock Age in Days',render:(_:unknown,r:AgeingRow)=>r.age??'Unavailable'},
     {title:'Ageing Bucket',dataIndex:'bucket'},
     {title:'Expiry Status',dataIndex:'expiryStatus'}
    ]}/>
    {page.pager}
    <div className="cs-notes">{notes.map(n=><p key={n}>{n}</p>)}<p>Select an underlined record to view read-only details.</p></div>
   </Card>
  </>}
  {tab==='distribution'&&<>
   {singleUnit?<BarChart title={`Known ageing coverage only · ${singleUnit}`} scaleLabel="" bars={dist.filter(d=>d.verified.length).map(d=>{const q=d.verified.reduce((n,r)=>n+(r.available??0),0);return {label:d.bucket,value:q,text:`${q} ${singleUnit} · known`}})}/>
    :<InfoPanel title="Known ageing coverage" rows={[['Chart',knownUnits.size?'Several quantity units are present; quantities are listed per bucket instead of a combined chart.':'No verified receipt-date and quantity coverage to chart.']]}/>}
   <Card className="cs-card">
    <Table className="cs-table" rowKey="bucket" dataSource={distPage.rows} pagination={false} scroll={{x:760}} columns={[
     {title:'Ageing Bucket',render:(_:unknown,d:typeof dist[number])=><Button type="link" className="cs-underline" onClick={()=>byBucket(d.bucket)}>{d.bucket}</Button>},
     {title:'Verified Available Quantity',dataIndex:'qty'},
     {title:'Coverage',dataIndex:'coverage'}
    ]}/>
    {distPage.pager}
    <div className="cs-notes"><p>{distNote(all)}</p></div>
   </Card>
  </>}
  {tab==='risk'&&<>
   <InfoPanel title="Analysis Coverage" rows={[['Available history',risk.some(r=>r.expiryStatus==='Expired')?`${risk.filter(r=>r.expiryStatus==='Expired').length} expired batch record(s) in this selected snapshot. This is not a complete-system expired-stock count.`:'No expired batch is recorded in this selected snapshot. This is not a complete-system expired-stock count.']]}/>
   <Card className="cs-card">
    <Table className="cs-table" rowKey="key" dataSource={riskPage.rows} pagination={false} scroll={{x:860}} locale={{emptyText:<Empty description="No near-expiry or expired batches in the applied filters."/>}} columns={[
     {title:'Item / Batch',render:(_:unknown,r:AgeingRow)=>itemLink(r,`${r.name} / ${r.batch}`)},
     {title:'Expiry Date',render:(_:unknown,r:AgeingRow)=>r.expiry?fmtDate(r.expiry):'—'},
     {title:'Days to Expiry',render:(_:unknown,r:AgeingRow)=>{const d=daysToExpiry(r,s.applied.asOf);return d==null?'—':d<0?`${-d} days past`:d}},
     {title:'Available Quantity',render:(_:unknown,r:AgeingRow)=>availableText(r)},
     {title:'Expiry Status',dataIndex:'expiryStatus'},
     {title:'Review Action',render:(_:unknown,r:AgeingRow)=>r.mapped?<Button type="link" onClick={()=>go({view:'batch',itemId:r.itemId,batchId:r.batch})}>View Batch</Button>:'Batch record unavailable'}
    ]}/>
    {riskPage.pager}
    <div className="cs-notes"><p>{riskNote(s.applied.asOf)}</p></div>
   </Card>
  </>}
  {tab!=='summary'&&<Space wrap><Button onClick={()=>go({view:'report-ageing',reportTab:'summary'})}>Back to Stock Ageing Report</Button></Space>}
 </div>
}
