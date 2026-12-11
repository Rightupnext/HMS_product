import {useServerReport,ReportQueryStatus,reportDataLabel} from './useServerReport';
import {useState} from 'react';
import {Button,Card,DatePicker,Empty,Select,Space,Table} from 'antd';
import dayjs from 'dayjs';
import {storeCategories,storeItems,storeLocations,storeToday} from '../storeData';
import {indentDepartments} from '../indentData';
import {InfoPanel} from '../purchase/purchaseUi';
import type {TransactionStore} from '../transactions/useTransactionStore';
import {consumptionFilterText,consumptionRows,defaultConsumptionFilters,deptUsage,inclusiveDays,monthlyUsage,partsText,periodLabel,sourceLine,usageFormula,type ConsumptionFilters,type ConsumptionRow,type DeptUsageRow,type MonthRow} from './consumptionReports';
import {unitOf,type ReportDoc} from './reportData';
import {BarChart,GenerateActions,ReportSummary,SearchSort,TabButtons,usePage,useReportState} from './reportUi';
import type {StoreNav} from '../CentralStoreWorkspace';

export type ConsumptionTab='summary'|'monthly'|'department';
const sorts=['Item Code ↑','Item Code ↓','Net Usage ↓','Average Usage ↓'];
export const useConsumptionReport=()=>useReportState<ConsumptionFilters>('consumption',defaultConsumptionFilters,sorts);
export const consumptionMeta=(s:ReturnType<typeof useConsumptionReport>,count:number)=>`${reportDataLabel()} · ${periodLabel(s.applied)} · ${count} ${count===1?'result':'results'} · Generated ${s.stamp}`;
const name=(id:string)=>storeItems.find(i=>i.id===id)?.name??id;
const monthNote='The selected month is incomplete where the date range does not cover it fully. Use confirmed issues minus accepted returns; purchase orders alone do not count as consumption.';
const deptNote='Department recorded usage is a net issue measure, not a verified physical stock count or clinical consumption. Store opening / closing balances are not repeated as department balances.';

export default function ConsumptionReport({tab,store,go}:{tab:ConsumptionTab;store:TransactionStore;go:StoreNav}){
 const s=useConsumptionReport(),{draft,set}=s,[error,setError]=useState('');
 const days=inclusiveDays(s.applied);
 const remote=useServerReport('consumption',s.applied,s.stamp,()=>consumptionRows(store.issues,store.returns,s.applied));
 const rows=remote.rows.filter(r=>s.matches(`${r.itemId} ${r.name}`)).sort((a,b)=>s.sort==='Item Code ↓'?b.itemId.localeCompare(a.itemId):s.sort==='Net Usage ↓'?b.net-a.net:s.sort==='Average Usage ↓'?b.average-a.average:a.itemId.localeCompare(b.itemId));
 const months=monthlyUsage(store.issues,store.returns,s.applied),depts=deptUsage(store.issues,store.returns,s.applied);
 const page=usePage(rows),monthPage=usePage(months),deptPage=usePage(depts);
 const count=tab==='summary'?rows.length:tab==='monthly'?months.length:depts.length;
 const notes=[rows[0]?usageFormula(rows[0],days):'No recorded usage in the applied filters.',`Source: ${sourceLine(rows)}.`];
 const deptUnits=new Set(depts.map(d=>unitOf(d.itemId))),deptItems=new Set(depts.map(d=>d.itemId));
 const generate=()=>{if(draft.from>draft.to){setError('The start date must be on or before the end date.');return}setError('');s.generate(draft)};
 const doc:ReportDoc=tab==='summary'?{key:'consumption',title:'Consumption Analysis',meta:consumptionMeta(s,count),filters:consumptionFilterText(s.applied),
  columns:[['code','Item Code'],['name','Item Name'],['opening','Opening Stock'],['received','Received Quantity'],['issued','Issued / Consumed Quantity'],['returned','Accepted Returns'],['closing','Closing Stock'],['average','Average Usage'],['period','Reporting Period']].map(([key,title])=>({key,title})),
  rows:rows.map(r=>({code:r.itemId,name:r.name,opening:`${r.opening} ${r.unit}`,received:`${r.received} ${r.unit}`,issued:`${r.issued} ${r.unit} issued`,returned:`${r.returned} ${r.unit}`,closing:`${r.closing} ${r.unit}`,average:`${r.average} ${r.unit} / 30 days`,period:periodLabel(s.applied)})),notes}
  :tab==='monthly'?{key:'consumption-monthly',title:'Monthly Recorded Usage Trend',meta:consumptionMeta(s,count),filters:consumptionFilterText(s.applied),columns:[['month','Month / Coverage'],['issued','Confirmed Issues'],['returned','Accepted Returns'],['net','Net Recorded Usage'],['average','Normalized Monthly Average']].map(([key,title])=>({key,title})),
  rows:months.map(m=>({month:m.label,issued:partsText(m.parts,'issued'),returned:partsText(m.parts,'returned'),net:partsText(m.parts,'net'),average:partsText(m.parts,'average')})),notes:[monthNote]}
  :{key:'consumption-dept',title:'Department-wise Recorded Usage',meta:consumptionMeta(s,count),filters:consumptionFilterText(s.applied),columns:[['dept','Department'],['item','Item / Code'],['issued','Confirmed Issues'],['returned','Accepted Returns'],['net','Net Recorded Usage'],['clinical','Clinical Consumption']].map(([key,title])=>({key,title})),
  rows:depts.map(d=>({dept:d.department,item:`${name(d.itemId)} / ${d.itemId}`,issued:`${d.issued} ${unitOf(d.itemId)}`,returned:`${d.returned} ${unitOf(d.itemId)}`,net:`${d.net} ${unitOf(d.itemId)}`,clinical:'Unavailable'})),notes:[deptNote]};
 const openDept=(d:DeptUsageRow)=>{set({department:d.department});s.generate({...s.applied,department:d.department});go({view:'report-consumption',reportTab:'summary'})};
 const openMonth=(m:MonthRow)=>{const start=`${m.key}-01`,end=dayjs(start).endOf('month').format('YYYY-MM-DD'),next={...s.applied,from:s.applied.from>start?s.applied.from:start,to:s.applied.to<end?s.applied.to:end};set({from:next.from,to:next.to});s.generate(next);go({view:'report-consumption',reportTab:'summary'})};
 return <div className="cs-stack"><ReportQueryStatus state={remote}/>
  <TabButtons tabs={[['summary','Consumption Summary'],['monthly','Monthly Trend'],['department','Department Analysis']]} value={tab} onChange={t=>go({view:'report-consumption',reportTab:t})}/>
  <Card className="cs-card">
   <div className="cs-filter-grid cs-indent-filters">
    <div className="cs-field"><label htmlFor="cs-co-range">Date Range</label><DatePicker.RangePicker inputReadOnly placement="bottomLeft" id={{start:'cs-co-range'}} format="DD MMM YYYY" allowClear={false} value={[dayjs(draft.from),dayjs(draft.to)]} disabledDate={d=>d.format('YYYY-MM-DD')>storeToday} onChange={v=>v?.[0]&&v[1]&&set({from:v[0].format('YYYY-MM-DD'),to:v[1].format('YYYY-MM-DD')})}/></div>
    <div className="cs-field"><label htmlFor="cs-co-store">Store</label><Select showSearch optionFilterProp="label" id="cs-co-store" value={draft.store} onChange={store=>set({store})} options={storeLocations.map(value=>({value,label:value}))}/></div>
    <div className="cs-field"><label htmlFor="cs-co-cat">Item Category</label><Select showSearch optionFilterProp="label" id="cs-co-cat" value={draft.category} onChange={category=>set({category,itemId:'All items'})} options={['All categories',...storeCategories].map(value=>({value,label:value}))}/></div>
    <div className="cs-field"><label htmlFor="cs-co-item">Item</label><Select optionFilterProp="label" id="cs-co-item" showSearch={{optionFilterProp:'label'}} value={draft.itemId} onChange={itemId=>set({itemId})} options={[{value:'All items',label:'All items'},...storeItems.filter(i=>draft.category==='All categories'||i.category===draft.category).map(i=>({value:i.id,label:`${i.name} / ${i.id}`}))]}/></div>
    <div className="cs-field cs-span-all"><label htmlFor="cs-co-dept">Department</label><Select showSearch optionFilterProp="label" id="cs-co-dept" value={draft.department} onChange={department=>set({department})} options={['All departments',...indentDepartments].map(value=>({value,label:value}))}/></div>
   </div>
   {error&&<p className="cs-caption cs-error-text cs-form-row">{error}</p>}
   <GenerateActions onGenerate={generate} onReset={()=>{s.reset();setError('')}}/>
  </Card>
  <ReportSummary busy={remote.loading||!!remote.error} meta={consumptionMeta(s,count)} filters={consumptionFilterText(s.applied)} onOutput={()=>go({view:'report-output',report:doc,reportBack:{view:'report-consumption',reportTab:tab}})}/>
  {tab==='summary'&&<>
   <SearchSort query={s.query} onQuery={s.setQuery} sort={s.sort} onSort={s.setSort} options={sorts}/>
   <Card className="cs-card">
    <Table className="cs-table" rowKey="itemId" dataSource={page.rows} pagination={false} scroll={{x:1180}} locale={{emptyText:<Empty description="No recorded usage in the applied filters."/>}} columns={[
     {title:'Item Code',render:(_:unknown,r:ConsumptionRow)=><Button type="link" className="cs-underline" onClick={()=>go({view:'report-consumption-item',itemId:r.itemId})}>{r.itemId}</Button>},
     {title:'Item Name',dataIndex:'name'},
     {title:'Opening Stock',render:(_:unknown,r:ConsumptionRow)=>`${r.opening} ${r.unit}`},
     {title:'Received Quantity',render:(_:unknown,r:ConsumptionRow)=>`${r.received} ${r.unit}`},
     {title:'Issued / Consumed Quantity',render:(_:unknown,r:ConsumptionRow)=>`${r.issued} ${r.unit} issued`},
     {title:'Accepted Returns',render:(_:unknown,r:ConsumptionRow)=>`${r.returned} ${r.unit}`},
     {title:'Closing Stock',render:(_:unknown,r:ConsumptionRow)=>`${r.closing} ${r.unit}`},
     {title:'Average Usage',render:(_:unknown,r:ConsumptionRow)=>`${r.average} ${r.unit} / 30 days`},
     {title:'Reporting Period',render:()=>periodLabel(s.applied)}
    ]}/>
    {page.pager}
    <div className="cs-notes">{notes.map(n=><p key={n}>{n}</p>)}<p>Select an underlined record to view read-only details.</p></div>
   </Card>
  </>}
  {tab==='monthly'&&<>
   <InfoPanel title="Analysis Coverage" rows={[['Available history',months.length>1?`${months.length} months of recorded issue history are available in the selected range.`:months.length===1?'Monthly trend unavailable: only one partial month of recorded issue history is available. No unsupported earlier values or trend line are shown.':'No recorded issues in the selected range.']]}/>
   <Card className="cs-card">
    <Table className="cs-table" rowKey="key" dataSource={monthPage.rows} pagination={false} scroll={{x:900}} locale={{emptyText:<Empty description="No recorded usage in the applied filters."/>}} columns={[
     {title:'Month / Coverage',render:(_:unknown,m:MonthRow)=><Button type="link" className="cs-underline" onClick={()=>openMonth(m)}>{m.label}</Button>},
     {title:'Confirmed Issues',render:(_:unknown,m:MonthRow)=>partsText(m.parts,'issued')},
     {title:'Accepted Returns',render:(_:unknown,m:MonthRow)=>partsText(m.parts,'returned')},
     {title:'Net Recorded Usage',render:(_:unknown,m:MonthRow)=>partsText(m.parts,'net')},
     {title:'Normalized Monthly Average',render:(_:unknown,m:MonthRow)=>partsText(m.parts,'average')}
    ]}/>
    {monthPage.pager}
    <div className="cs-notes"><p>{monthNote}</p></div>
   </Card>
  </>}
  {tab==='department'&&<>
   {depts.length>0&&(deptUnits.size===1?<BarChart title={`Net recorded issues · ${deptItems.size===1?name([...deptItems][0]):'selected items'} (${[...deptUnits][0]})`} scaleLabel="" bars={depts.map(d=>({label:deptItems.size===1?d.department:`${d.department} · ${d.itemId}`,value:d.net,text:`${d.net} ${unitOf(d.itemId)}`}))}/>
    :<InfoPanel title="Net recorded issues" rows={[['Chart','Several quantity units are present; no combined-unit department chart is shown.']]}/>)}
   <Card className="cs-card">
    <Table className="cs-table" rowKey="key" dataSource={deptPage.rows} pagination={false} scroll={{x:900}} locale={{emptyText:<Empty description="No recorded usage in the applied filters."/>}} columns={[
     {title:'Department',render:(_:unknown,d:DeptUsageRow)=><Button type="link" className="cs-underline" onClick={()=>openDept(d)}>{d.department}</Button>},
     {title:'Item / Code',render:(_:unknown,d:DeptUsageRow)=>`${name(d.itemId)} / ${d.itemId}`},
     {title:'Confirmed Issues',render:(_:unknown,d:DeptUsageRow)=>`${d.issued} ${unitOf(d.itemId)}`},
     {title:'Accepted Returns',render:(_:unknown,d:DeptUsageRow)=>`${d.returned} ${unitOf(d.itemId)}`},
     {title:'Net Recorded Usage',render:(_:unknown,d:DeptUsageRow)=>`${d.net} ${unitOf(d.itemId)}`},
     {title:'Clinical Consumption',render:()=>'Unavailable'}
    ]}/>
    {deptPage.pager}
    <div className="cs-notes"><p>{deptNote}</p></div>
   </Card>
  </>}
  {tab!=='summary'&&<Space wrap><Button onClick={()=>go({view:'report-consumption',reportTab:'summary'})}>Back to Consumption Analysis</Button></Space>}
 </div>
}
