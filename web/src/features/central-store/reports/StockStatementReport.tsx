import {useServerReport,ReportQueryStatus,reportDataLabel} from './useServerReport';
import {useMemo,useState} from 'react';
import {Button,Card,DatePicker,Empty,Select,Space,Table,Tag} from 'antd';
import dayjs from 'dayjs';
import {fmtDate,storeCategories,storeItems,storeLocations,storeToday,type StockStatus} from '../storeData';
import {defaultStockFilters,generatedStamp,sourceText,stockFilterText,stockFormula,stockStatement,type ReportDoc,type StockFilters,type StockRow} from './reportData';
import {GenerateActions,ReportSummary,SearchSort,usePage,useRemembered} from './reportUi';
import type {StoreNav} from '../CentralStoreWorkspace';

const statuses:('All'|StockStatus)[]=['All','In Stock','Low Stock','Out of Stock'];
const sorts=['Item Code ↑','Item Code ↓','Item Name ↑','Closing Stock ↓','Closing Stock ↑'];
const statusColor={'In Stock':'green','Low Stock':'gold','Out of Stock':'red'} as const;
const columns=[['itemId','Item Code'],['name','Item Name'],['category','Category'],['unit','Unit'],['opening','Opening Stock'],['received','Received Quantity'],['issued','Issued Quantity'],['returned','Accepted Returns'],['adjustments','Adjustments'],['closing','Closing Stock'],['available','Available Quantity'],['status','Stock Status']] as const;

export function useStockStatement(itemId?:string){
 const [draft,setDraft]=useRemembered<StockFilters>('stock.draft',defaultStockFilters);
 const [applied,setApplied]=useRemembered<StockFilters>('stock.applied',defaultStockFilters);
 const [stamp,setStamp]=useRemembered('stock.stamp',generatedStamp());
 const [query,setQuery]=useRemembered('stock.query','');
 const [sort,setSort]=useRemembered('stock.sort',sorts[0]);
 const scope=itemId?{...applied,itemId,status:'All' as const,category:'All categories'}:applied;
 const remote=useServerReport('stock',scope,stamp,()=>stockStatement(scope));
 const all=remote.rows;
 const rows=all.filter(r=>`${r.itemId} ${r.name} ${r.category}`.toLowerCase().includes(query.trim().toLowerCase())).sort((a,b)=>sort==='Item Code ↓'?b.itemId.localeCompare(a.itemId):sort==='Item Name ↑'?a.name.localeCompare(b.name):sort==='Closing Stock ↓'?b.closing-a.closing:sort==='Closing Stock ↑'?a.closing-b.closing:a.itemId.localeCompare(b.itemId));
 const meta=`${reportDataLabel()} · Opening ${fmtDate(applied.opening)} · As of ${fmtDate(applied.asOf)} · ${rows.length} ${rows.length===1?'result':'results'} · Generated ${stamp}`;
 return {draft,setDraft,applied,setApplied,stamp,setStamp,query,setQuery,sort,setSort,rows,meta,remote};
}
const formulaNote=(rows:StockRow[])=>{const r=rows[0];return r?`Closing = opening + posted receipts + accepted returns + signed adjustments − confirmed issues. ${rows.length===1?'Sample':`First row (${r.itemId})`}: ${stockFormula(r)}. Available = ${r.available}${r.available===r.closing?'; no separate holds recorded in this selected snapshot.':' saleable after excluding expired or blocked batches.'}`:'No items match the applied filters.'};

export function stockReportDoc(s:ReturnType<typeof useStockStatement>):ReportDoc{
 return {key:'stock',title:'Stock Statement',meta:s.meta,filters:stockFilterText(s.applied),columns:columns.map(([key,title])=>({key,title})),rows:s.rows.map(r=>Object.fromEntries(columns.map(([k])=>[k,r[k]]))),notes:[formulaNote(s.rows),`Source: ${sourceText(s.rows)}`]};
}

export default function StockStatementReport({go}:{go:StoreNav}){
 const s=useStockStatement(),{draft,setDraft}=s;
 const [error,setError]=useState('');
 const page=usePage(s.rows);
 const itemOptions=useMemo(()=>storeItems.filter(i=>draft.category==='All categories'||i.category===draft.category),[draft.category]);
 const set=(p:Partial<StockFilters>)=>setDraft({...draft,...p});
 function generate(){if(draft.opening>draft.asOf){setError('Opening balance date must be on or before the as-of date.');return}if(draft.asOf>storeToday){setError('As-of date cannot be in the future.');return}setError('');s.setApplied(draft);s.setStamp(generatedStamp())}
 const openItem=(itemId:string)=>go({view:'report-stock-item',itemId});
 return <div className="cs-stack"><ReportQueryStatus state={s.remote}/>
  <Space wrap><Button type="primary">Stock Statement</Button><Button disabled={!s.rows.length} onClick={()=>openItem(s.rows[0].itemId)}>Item / Batch Details</Button></Space>
  <Card className="cs-card">
   <div className="cs-filter-grid cs-indent-filters">
    <div className="cs-field"><label htmlFor="cs-st-store">Store</label><Select showSearch optionFilterProp="label" id="cs-st-store" value={draft.store} onChange={store=>set({store})} options={storeLocations.map(value=>({value,label:value}))}/></div>
    <div className="cs-field"><label htmlFor="cs-st-cat">Item Category</label><Select showSearch optionFilterProp="label" id="cs-st-cat" value={draft.category} onChange={category=>set({category,itemId:'All items'})} options={['All categories',...storeCategories].map(value=>({value,label:value}))}/></div>
    <div className="cs-field"><label htmlFor="cs-st-item">Item</label><Select optionFilterProp="label" id="cs-st-item" showSearch={{optionFilterProp:'label'}} value={draft.itemId} onChange={itemId=>set({itemId})} options={[{value:'All items',label:'All items'},...itemOptions.map(i=>({value:i.id,label:`${i.name} / ${i.id}`}))]}/></div>
    <div className="cs-field"><label htmlFor="cs-st-status">Stock Status</label><Select showSearch optionFilterProp="label" id="cs-st-status" value={draft.status} onChange={status=>set({status})} options={statuses.map(value=>({value,label:value==='All'?'All statuses':value}))}/></div>
   </div>
   <div className="cs-filter-grid cs-form-grid-2 cs-form-row">
    <div className="cs-field"><label htmlFor="cs-st-asof">As-of Date</label><DatePicker inputReadOnly placement="bottomLeft" id="cs-st-asof" format="DD MMM YYYY" value={dayjs(draft.asOf)} allowClear={false} disabledDate={d=>d.format('YYYY-MM-DD')>storeToday} onChange={d=>d&&set({asOf:d.format('YYYY-MM-DD')})}/></div>
    <div className="cs-field"><label htmlFor="cs-st-open">Opening Balance Date</label><DatePicker inputReadOnly placement="bottomLeft" id="cs-st-open" format="DD MMM YYYY" value={dayjs(draft.opening)} allowClear={false} onChange={d=>d&&set({opening:d.format('YYYY-MM-DD')})}/></div>
   </div>
   {error&&<p className="cs-caption cs-error-text cs-form-row">{error}</p>}
   <GenerateActions onGenerate={generate} onReset={()=>{setDraft(defaultStockFilters);s.setApplied(defaultStockFilters);s.setQuery('');s.setStamp(generatedStamp());setError('')}}/>
  </Card>
  <ReportSummary busy={s.remote.loading||!!s.remote.error} meta={s.meta} filters={stockFilterText(s.applied)} onOutput={()=>go({view:'report-output',report:stockReportDoc(s),reportBack:{view:'report-stock'}})}/>
  <SearchSort query={s.query} onQuery={s.setQuery} sort={s.sort} onSort={s.setSort} options={sorts}/>
  <Card className="cs-card">
   <Table className="cs-table" rowKey="itemId" dataSource={page.rows} pagination={false} scroll={{x:1200}} locale={{emptyText:<Empty description="No items match the applied filters."/>}} columns={[
    {title:'Item Code',render:(_:unknown,r:StockRow)=><Button type="link" className="cs-underline" onClick={()=>openItem(r.itemId)}>{r.itemId}</Button>},
    ...columns.slice(1,11).map(([key,title])=>({title,dataIndex:key})),
    {title:'Stock Status',render:(_:unknown,r:StockRow)=><Tag color={statusColor[r.status]}>{r.status}</Tag>}
   ]}/>
   {page.pager}
   <div className="cs-notes"><p>{formulaNote(s.rows)}</p><p>Source: {sourceText(s.rows)} Select an underlined record to view read-only details.</p></div>
  </Card>
 </div>
}
