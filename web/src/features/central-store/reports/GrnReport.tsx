import {useServerReport,ReportQueryStatus,reportDataLabel} from './useServerReport';
import {useState} from 'react';
import {Button,Card,DatePicker,Empty,Input,Select,Space,Table} from 'antd';
import dayjs from 'dayjs';
import {storeItems,storeLocations,storeToday} from '../storeData';
import {money,vendors} from '../purchase/purchaseData';
import {grnStatuses,isPosted,type Grn} from '../purchase/grnData';
import {InfoPanel} from '../purchase/purchaseUi';
import type {PurchaseStore} from '../purchase/usePurchaseStore';
import {approvalStatuses,dailyGroups,defaultGrnFilters,generatedStamp,grnFilterText,grnQty,grnRows,grnStatusLabel,grnValue,monthlyGroups,type GrnFilters,type GrnGroup,type ReportDoc} from './reportData';
import {GenerateActions,ReportSummary,SearchSort,usePage,useRemembered} from './reportUi';
import type {StoreNav} from '../CentralStoreWorkspace';

export type GrnTab='summary'|'daily'|'monthly';
const sorts=['GRN Number ↑','GRN Number ↓','GRN Date ↓','Accepted Value ↓'];
const tabs:[GrnTab,string][]=[['summary','Summary'],['daily','Daily Summary'],['monthly','Monthly Summary']];

export function useGrnReport(store:PurchaseStore){
 const [draft,setDraft]=useRemembered<GrnFilters>('grn.draft',defaultGrnFilters);
 const [applied,setApplied]=useRemembered<GrnFilters>('grn.applied',defaultGrnFilters);
 const [stamp,setStamp]=useRemembered('grn.stamp',generatedStamp());
 const [query,setQuery]=useRemembered('grn.query','');
 const [sort,setSort]=useRemembered('grn.sort',sorts[0]);
 const value=(g:Grn)=>grnValue(g,store.pos);
 const remote=useServerReport('grn',applied,stamp,()=>grnRows(store.grns,applied));
 const rows=remote.rows.filter(g=>`${g.id} ${g.vendor} ${g.poId??''} ${g.status}`.toLowerCase().includes(query.trim().toLowerCase())).sort((a,b)=>sort==='GRN Number ↓'?b.id.localeCompare(a.id):sort==='GRN Date ↓'?b.at.localeCompare(a.at):sort==='Accepted Value ↓'?(value(b)??0)-(value(a)??0):a.id.localeCompare(b.id));
 const meta=(count:number)=>`${reportDataLabel()} · ${dayjs(applied.from).format('DD')}–${dayjs(applied.to).format('DD MMM YYYY')} · ${count} ${count===1?'result':'results'} · Generated ${stamp}`;
 return {remote,draft,setDraft,applied,setApplied,stamp,setStamp,query,setQuery,sort,setSort,rows,meta,value};
}
type Report=ReturnType<typeof useGrnReport>;
const valueText=(g:Grn,v:number|undefined)=>v==null?'Not available':`${money(v)}${isPosted(g)?'':' · proposed'}`;
function summaryNotes(r:Report){
 const posted=r.rows.filter(isPosted),open=r.rows.filter(g=>!isPosted(g)),proposed=open.reduce((n,g)=>n+(r.value(g)??0),0);
 return [`${posted.length?`Only ${posted.map(g=>g.id).join(', ')} contribute${posted.length===1?'s':''} to posted receipt totals.`:'No posted GRNs in the filtered records.'}${open.length?` ${open.map(g=>g.id).join(', ')} ${open.length===1?'is':'are'} unposted as of ${dayjs(r.applied.to).format('DD MMM')}; proposed ${money(proposed)} is excluded from received value.`:''} Values use each PO's recorded tax basis; Direct GRNs use their recorded purchase rate.`,`Source: ${r.rows.map(g=>g.id).join(', ')||'no GRNs'}; mixed quantity units remain separate.`];
}
export function grnReportDoc(r:Report,tab:GrnTab,store:PurchaseStore):ReportDoc{
 const filters=grnFilterText(r.applied);
 if(tab==='summary')return {key:'grn',title:'GRN Reports',meta:r.meta(r.rows.length),filters,columns:[['id','GRN Number'],['date','GRN Date'],['supplier','Supplier'],['po','PO Number'],['accepted','Accepted Quantity'],['rejected','Rejected Quantity'],['quarantined','Quarantined / On-hold Quantity'],['value','Accepted Value'],['status','GRN Status']].map(([key,title])=>({key,title})),
  rows:r.rows.map(g=>({id:g.id,date:dayjs(g.at).format('DD MMM YYYY'),supplier:g.vendor,po:g.poId??'Direct GRN',accepted:grnQty(g,'accepted'),rejected:grnQty(g,'rejected'),quarantined:grnQty(g,'quarantined'),value:valueText(g,r.value(g)),status:grnStatusLabel(g)})),notes:summaryNotes(r)};
 const groups=tab==='daily'?dailyGroups(r.rows,store.pos):monthlyGroups(r.rows,store.pos,r.applied);
 return {key:'grn-'+tab,title:tab==='daily'?'Daily GRN Summary':'Monthly GRN Summary',meta:r.meta(groups.length),filters,columns:[['label',tab==='daily'?'Receipt Date':'Receipt Month'],['count','GRN Count'],['posted','Posted'],['unposted','Unposted'],['qty','Posted Accepted Quantity'],['value','Posted Accepted Value']].map(([key,title])=>({key,title})),
  rows:groups.map(x=>({label:x.label,count:x.grns.length,posted:x.posted,unposted:x.unposted,qty:x.postedQty,value:money(x.postedValue)})),notes:[groupNote(groups,tab)]};
}
const groupNote=(groups:GrnGroup[],tab:GrnTab)=>tab==='daily'?`Counts refer only to the ${groups.reduce((n,g)=>n+g.grns.length,0)} filtered GRN records. Unposted receipts contribute no posted value; their proposed acceptance is excluded.`:`${groups.length===1?`${groups[0].label.split(' · ')[0]} is ${groups[0].label.includes('·')?'a partial reporting month':'the only month in range'}. No previous equivalent month is available for a comparison.`:'Each month includes only receipts inside the selected date range.'} Do not treat proposed or quarantined quantities as usable stock.`;

export default function GrnReport({tab,store,go}:{tab:GrnTab;store:PurchaseStore;go:StoreNav}){
 const r=useGrnReport(store),{draft,setDraft}=r;
 const [error,setError]=useState('');
 const set=(p:Partial<GrnFilters>)=>setDraft({...draft,...p});
 const summaryPage=usePage(r.rows);
 const groups=tab==='daily'?dailyGroups(r.rows,store.pos):monthlyGroups(r.rows,store.pos,r.applied);
 const groupPage=usePage(groups);
 const maxValue=Math.max(0,...groups.map(g=>g.postedValue));
 function generate(){if(!draft.from||!draft.to||draft.from>draft.to){setError('Select a valid date range: the start date must be on or before the end date.');return}setError('');r.setApplied(draft);r.setStamp(generatedStamp())}
 const output=()=>go({view:'report-output',report:grnReportDoc(r,tab,store),reportBack:{view:'report-grn',reportTab:tab}});
 const openDay=(g:GrnGroup)=>{const f={...r.applied,from:tab==='daily'?g.key:r.applied.from>`${g.key}-01`?r.applied.from:`${g.key}-01`,to:tab==='daily'?g.key:r.applied.to<dayjs(`${g.key}-01`).endOf('month').format('YYYY-MM-DD')?r.applied.to:dayjs(`${g.key}-01`).endOf('month').format('YYYY-MM-DD')};setDraft(f);r.setApplied(f);go({view:'report-grn',reportTab:'summary'})};
 return <div className="cs-stack"><ReportQueryStatus state={r.remote}/>
  <Space wrap>{tabs.map(([key,label])=><Button key={key} type={tab===key?'primary':'default'} aria-pressed={tab===key} onClick={()=>go({view:'report-grn',reportTab:key})}>{label}</Button>)}</Space>
  <Card className="cs-card">
   <div className="cs-filter-grid cs-indent-filters">
    <div className="cs-field"><label htmlFor="cs-gr-range">Date Range</label><DatePicker.RangePicker inputReadOnly placement="bottomLeft" id={{start:'cs-gr-range'}} format="DD MMM YYYY" value={[dayjs(draft.from),dayjs(draft.to)]} allowClear={false} disabledDate={d=>d.format('YYYY-MM-DD')>storeToday} onChange={v=>v?.[0]&&v[1]&&set({from:v[0].format('YYYY-MM-DD'),to:v[1].format('YYYY-MM-DD')})}/></div>
    <div className="cs-field"><label htmlFor="cs-gr-store">Store</label><Select showSearch optionFilterProp="label" id="cs-gr-store" value={draft.store} onChange={store=>set({store})} options={storeLocations.map(value=>({value,label:value}))}/></div>
    <div className="cs-field"><label htmlFor="cs-gr-supplier">Supplier</label><Select showSearch optionFilterProp="label" id="cs-gr-supplier" value={draft.supplier} onChange={supplier=>set({supplier})} options={['All suppliers',...vendors].map(value=>({value,label:value}))}/></div>
    <div className="cs-field"><label htmlFor="cs-gr-no">GRN Number</label><Input id="cs-gr-no" allowClear placeholder="All GRNs" value={draft.grnNo} onChange={e=>set({grnNo:e.target.value})}/></div>
    <div className="cs-field"><label htmlFor="cs-gr-po">Purchase Order Number</label><Input id="cs-gr-po" allowClear placeholder="All POs" value={draft.poNo} onChange={e=>set({poNo:e.target.value})}/></div>
    <div className="cs-field"><label htmlFor="cs-gr-item">Item</label><Select optionFilterProp="label" id="cs-gr-item" showSearch={{optionFilterProp:'label'}} value={draft.itemId} onChange={itemId=>set({itemId})} options={[{value:'All PO items',label:'All PO items'},...storeItems.map(i=>({value:i.id,label:`${i.name} / ${i.id}`}))]}/></div>
    <div className="cs-field"><label htmlFor="cs-gr-status">GRN Status</label><Select showSearch optionFilterProp="label" id="cs-gr-status" value={draft.status} onChange={status=>set({status})} options={['All statuses',...grnStatuses].map(value=>({value,label:value}))}/></div>
    <div className="cs-field"><label htmlFor="cs-gr-approval">Approval Status</label><Select showSearch optionFilterProp="label" id="cs-gr-approval" value={draft.approval} onChange={approval=>set({approval})} options={['All approval statuses',...approvalStatuses].map(value=>({value,label:value}))}/></div>
   </div>
   {error&&<p className="cs-caption cs-error-text cs-form-row">{error}</p>}
   <GenerateActions onGenerate={generate} onReset={()=>{setDraft(defaultGrnFilters);r.setApplied(defaultGrnFilters);r.setQuery('');r.setStamp(generatedStamp());setError('')}}/>
  </Card>
  <ReportSummary busy={r.remote.loading||!!r.remote.error} meta={r.meta(tab==='summary'?r.rows.length:groups.length)} filters={grnFilterText(r.applied)} onOutput={output}/>
  {tab==='summary'&&<>
   <SearchSort query={r.query} onQuery={r.setQuery} sort={r.sort} onSort={r.setSort} options={sorts}/>
   <Card className="cs-card">
    <Table className="cs-table" rowKey="id" dataSource={summaryPage.rows} pagination={false} scroll={{x:1240}} locale={{emptyText:<Empty description="No GRNs match the applied filters."/>}} columns={[
     {title:'GRN Number',render:(_:unknown,g:Grn)=><Button type="link" className="cs-underline" onClick={()=>go({view:'report-grn-details',grnId:g.id})}>{g.id}</Button>},
     {title:'GRN Date',render:(_:unknown,g:Grn)=>dayjs(g.at).format('DD MMM YYYY')},
     {title:'Supplier',dataIndex:'vendor'},
     {title:'PO Number',render:(_:unknown,g:Grn)=>g.poId??'Direct GRN'},
     {title:'Accepted Quantity',render:(_:unknown,g:Grn)=>grnQty(g,'accepted')},
     {title:'Rejected Quantity',render:(_:unknown,g:Grn)=>grnQty(g,'rejected')},
     {title:'Quarantined / On-hold Quantity',render:(_:unknown,g:Grn)=>grnQty(g,'quarantined')},
     {title:'Accepted Value',render:(_:unknown,g:Grn)=>valueText(g,r.value(g))},
     {title:'GRN Status',render:(_:unknown,g:Grn)=>grnStatusLabel(g)},
     {title:'Actions',render:(_:unknown,g:Grn)=><Button type="link" onClick={()=>go({view:'grn-details',grnId:g.id})}>View GRN</Button>}
    ]}/>
    {summaryPage.pager}
    <div className="cs-notes">{summaryNotes(r).map(n=><p key={n}>{n}</p>)}<p>Select an underlined record to view read-only details.</p></div>
   </Card>
  </>}
  {tab==='daily'&&groups.length>0&&<Card className="cs-card cs-info-card" title="Posted accepted value by receipt day">
   <p className="cs-caption">Scale: 0 to {Math.round(maxValue)} · selected filtered records only</p>
   <div className="cs-bars">{groups.map(g=><div key={g.key} className="cs-bar-row"><span>{g.label}</span><div className="cs-bar-track" role="img" aria-label={`${g.label}: ${money(g.postedValue)}`}><div className="cs-bar-fill" style={{width:maxValue?`${g.postedValue/maxValue*100}%`:'0%'}}/></div><b>{money(g.postedValue)}{g.unposted&&!g.posted?' · unposted excluded':''}</b></div>)}</div>
  </Card>}
  {tab==='monthly'&&<InfoPanel title="Analysis Coverage" rows={[['Available history',groups.length>1?`${groups.length} months are present in the selected source snapshot.`:groups.length===1?'Monthly trend unavailable: only one partial month is present in the selected source snapshot.':'No receipts in the selected range.']]}/>}
  {tab!=='summary'&&<Card className="cs-card">
   <Table className="cs-table" rowKey="key" dataSource={groupPage.rows} pagination={false} scroll={{x:900}} locale={{emptyText:<Empty description="No GRNs match the applied filters."/>}} columns={[
    {title:tab==='daily'?'Receipt Date':'Receipt Month',render:(_:unknown,g:GrnGroup)=><Button type="link" className="cs-underline" onClick={()=>openDay(g)}>{g.label}</Button>},
    {title:'GRN Count',render:(_:unknown,g:GrnGroup)=>g.grns.length},
    {title:'Posted',dataIndex:'posted'},
    {title:'Unposted',dataIndex:'unposted'},
    {title:'Posted Accepted Quantity',dataIndex:'postedQty'},
    {title:'Posted Accepted Value',render:(_:unknown,g:GrnGroup)=>money(g.postedValue)}
   ]}/>
   {groupPage.pager}
   <div className="cs-notes"><p>{groupNote(groups,tab)}</p></div>
  </Card>}
  {tab!=='summary'&&<Space wrap><Button onClick={()=>go({view:'report-grn',reportTab:'summary'})}>Back to GRN Reports</Button></Space>}
 </div>
}
