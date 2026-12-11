import {useServerReport,ReportQueryStatus,reportDataLabel} from './useServerReport';
import {useState} from 'react';
import {Button,Card,DatePicker,Empty,Input,Select,Space,Table} from 'antd';
import dayjs from 'dayjs';
import {fmtDate,storeItems,storeLocations,storeToday} from '../storeData';
import {indentDepartments} from '../indentData';
import {InfoPanel} from '../purchase/purchaseUi';
import type {TransactionStore} from '../transactions/useTransactionStore';
import {defaultIssueFilters,deptIssueRows,issueFilterText,issueNotes,issueRows,issueStatusOptions,type DeptIssueRow,type IssueFilters,type IssueRow} from './issueAgeingReports';
import {unitOf,type ReportDoc} from './reportData';
import {GenerateActions,ReportSummary,SearchSort,TabButtons,usePage,useReportState} from './reportUi';
import type {StoreNav} from '../CentralStoreWorkspace';

export type IssueTab='summary'|'department';
const sorts=['Issue Number ↑','Issue Number ↓','Issue Date ↓','Department ↑'];
export const useIssueReport=()=>useReportState<IssueFilters>('issue',defaultIssueFilters,sorts);
export const issueMeta=(s:ReturnType<typeof useIssueReport>,count:number)=>`${reportDataLabel()} · ${dayjs(s.applied.from).format('DD')}–${fmtDate(s.applied.to)} · ${count} ${count===1?'result':'results'} · Generated ${s.stamp}`;
const name=(id:string)=>storeItems.find(i=>i.id===id)?.name??id;
const deptNote='Keep packs and boxes separate. Rows reference their issue documents. No physical department consumption is inferred from these supply records.';

export default function IssueReport({tab,store,go}:{tab:IssueTab;store:TransactionStore;go:StoreNav}){
 const s=useIssueReport(),{draft,set}=s,[error,setError]=useState('');
 const remote=useServerReport('issue',s.applied,s.stamp,()=>issueRows(store.issues,s.applied));
 const rows=remote.rows.filter(r=>s.matches(`${r.issue.id} ${r.issue.department} ${r.itemId} ${name(r.itemId)} ${r.issue.issuedBy}`)).sort((a,b)=>s.sort==='Issue Number ↓'?b.issue.id.localeCompare(a.issue.id):s.sort==='Issue Date ↓'?b.issue.date.localeCompare(a.issue.date):s.sort==='Department ↑'?a.issue.department.localeCompare(b.issue.department):a.issue.id.localeCompare(b.issue.id)||a.itemId.localeCompare(b.itemId));
 const dept=deptIssueRows(rows,store.returns),page=usePage(rows),deptPage=usePage(dept);
 const notes=issueNotes(rows,store.returns),units=new Set(rows.map(r=>unitOf(r.itemId))),depts=new Set(rows.map(r=>r.issue.department));
 const count=tab==='summary'?rows.length:dept.length;
 const generate=()=>{if(draft.from>draft.to){setError('The start date must be on or before the end date.');return}setError('');s.generate(draft)};
 const doc:ReportDoc=tab==='summary'?{key:'issue',title:'Issue Report',meta:issueMeta(s,count),filters:issueFilterText(s.applied),
  columns:[['no','Issue Number'],['date','Issue Date'],['dept','Department'],['code','Item Code'],['item','Item Name'],['qty','Quantity Issued'],['unit','Unit'],['by','Issued By'],['status','Transaction Status']].map(([key,title])=>({key,title})),
  rows:rows.map(r=>({no:r.issue.id,date:fmtDate(r.issue.date),dept:r.issue.department,code:r.itemId,item:name(r.itemId),qty:r.qty,unit:unitOf(r.itemId),by:r.issue.issuedBy,status:r.issue.status})),notes}
  :{key:'issue-dept',title:'Department-wise Issue Analysis',meta:issueMeta(s,count),filters:issueFilterText(s.applied),columns:[['dept','Department'],['item','Item / Unit'],['issued','Confirmed Issued'],['returned','Accepted Returns'],['refs','Issue References']].map(([key,title])=>({key,title})),
  rows:dept.map(d=>({dept:d.department,item:`${name(d.itemId)} / ${unitOf(d.itemId)}`,issued:`${d.issued} ${unitOf(d.itemId)}`,returned:`${d.returned} ${unitOf(d.itemId)}`,refs:d.refs.join(', ')})),notes:[deptNote]};
 const openDept=(d:DeptIssueRow)=>{const next={...s.applied,department:d.department};set({department:d.department});s.generate(next);go({view:'report-issue',reportTab:'summary'})};
 const deptItems=storeItems.filter(i=>store.issues.some(x=>(draft.department==='All departments'||x.department===draft.department)&&x.lines.some(l=>l.itemId===i.id)));
 return <div className="cs-stack"><ReportQueryStatus state={remote}/>
  <TabButtons tabs={[['summary','Issue Summary'],['department','Department-wise Analysis']]} value={tab} onChange={t=>go({view:'report-issue',reportTab:t})}/>
  <Card className="cs-card">
   <div className="cs-filter-grid cs-indent-filters">
    <div className="cs-field"><label htmlFor="cs-is-range">Date Range</label><DatePicker.RangePicker inputReadOnly placement="bottomLeft" id={{start:'cs-is-range'}} format="DD MMM YYYY" allowClear={false} value={[dayjs(draft.from),dayjs(draft.to)]} disabledDate={d=>d.format('YYYY-MM-DD')>storeToday} onChange={v=>v?.[0]&&v[1]&&set({from:v[0].format('YYYY-MM-DD'),to:v[1].format('YYYY-MM-DD')})}/></div>
    <div className="cs-field"><label htmlFor="cs-is-store">Store</label><Select showSearch optionFilterProp="label" id="cs-is-store" value={draft.store} onChange={store=>set({store})} options={storeLocations.map(value=>({value,label:value}))}/></div>
    <div className="cs-field"><label htmlFor="cs-is-dept">Department</label><Select showSearch optionFilterProp="label" id="cs-is-dept" value={draft.department} onChange={department=>set({department,itemId:'All issued items'})} options={['All departments',...indentDepartments].map(value=>({value,label:value}))}/></div>
    <div className="cs-field"><label htmlFor="cs-is-item">Item</label><Select optionFilterProp="label" id="cs-is-item" showSearch={{optionFilterProp:'label'}} value={draft.itemId} onChange={itemId=>set({itemId})} options={[{value:'All issued items',label:draft.department==='All departments'?'All issued items':`All ${draft.department} issued items`},...deptItems.map(i=>({value:i.id,label:`${i.name} / ${i.id}`}))]}/></div>
   </div>
   <div className="cs-filter-grid cs-filter-3 cs-form-row">
    <div className="cs-field"><label htmlFor="cs-is-no">Issue Number</label><Input id="cs-is-no" allowClear placeholder="All issues" value={draft.issueNo} onChange={e=>set({issueNo:e.target.value})}/></div>
    <div className="cs-field"><label htmlFor="cs-is-type">Issue Type</label><Select showSearch optionFilterProp="label" id="cs-is-type" value={draft.issueType} onChange={issueType=>set({issueType})} options={[{value:'Department Indent',label:'Department Indent'}]}/></div>
    <div className="cs-field"><label htmlFor="cs-is-status">Transaction Status</label><Select showSearch optionFilterProp="label" id="cs-is-status" value={draft.status} onChange={status=>set({status})} options={issueStatusOptions.map(value=>({value,label:value}))}/></div>
   </div>
   {error&&<p className="cs-caption cs-error-text cs-form-row">{error}</p>}
   <GenerateActions onGenerate={generate} onReset={()=>{s.reset();setError('')}}/>
  </Card>
  <ReportSummary busy={remote.loading||!!remote.error} meta={issueMeta(s,count)} filters={issueFilterText(s.applied)} onOutput={()=>go({view:'report-output',report:doc,reportBack:{view:'report-issue',reportTab:tab}})}/>
  {tab==='summary'?<>
   <SearchSort query={s.query} onQuery={s.setQuery} sort={s.sort} onSort={s.setSort} options={sorts}/>
   <Card className="cs-card">
    <Table className="cs-table" rowKey="key" dataSource={page.rows} pagination={false} scroll={{x:1100}} locale={{emptyText:<Empty description="No issue records match the applied filters."/>}} columns={[
     {title:'Issue Number',render:(_:unknown,r:IssueRow)=><Button type="link" className="cs-underline" onClick={()=>go({view:'report-issue-details',issueId:r.issue.id})}>{r.issue.id}</Button>},
     {title:'Issue Date',render:(_:unknown,r:IssueRow)=>fmtDate(r.issue.date)},
     {title:'Department',render:(_:unknown,r:IssueRow)=>r.issue.department},
     {title:'Item Code',dataIndex:'itemId'},
     {title:'Item Name',render:(_:unknown,r:IssueRow)=>name(r.itemId)},
     {title:'Quantity Issued',dataIndex:'qty'},
     {title:'Unit',render:(_:unknown,r:IssueRow)=>unitOf(r.itemId)},
     {title:'Issued By',render:(_:unknown,r:IssueRow)=>r.issue.issuedBy},
     {title:'Transaction Status',render:(_:unknown,r:IssueRow)=>r.issue.status}
    ]}/>
    {page.pager}
    <div className="cs-notes">{notes.map(n=><p key={n}>{n}</p>)}<p>Select an underlined record to view read-only details.</p></div>
   </Card>
  </>:<>
   <InfoPanel title="Analysis Coverage" rows={[['Available history',rows.length?`${depts.size===1?`Only ${[...depts][0]}`:`${depts.size} departments`} and ${units.size===1?'one quantity unit':`${units.size} different quantity units`} ${depts.size===1&&units.size===1?'is':'are'} present.${units.size>1?' No combined-unit department comparison chart is shown.':''}`:'No confirmed issues in the selected range.']]}/>
   <Card className="cs-card">
    <Table className="cs-table" rowKey="key" dataSource={deptPage.rows} pagination={false} scroll={{x:860}} locale={{emptyText:<Empty description="No issue records match the applied filters."/>}} columns={[
     {title:'Department',render:(_:unknown,d:DeptIssueRow)=><Button type="link" className="cs-underline" onClick={()=>openDept(d)}>{d.department}</Button>},
     {title:'Item / Unit',render:(_:unknown,d:DeptIssueRow)=>`${name(d.itemId)} / ${unitOf(d.itemId)}`},
     {title:'Confirmed Issued',render:(_:unknown,d:DeptIssueRow)=>`${d.issued} ${unitOf(d.itemId)}`},
     {title:'Accepted Returns',render:(_:unknown,d:DeptIssueRow)=>`${d.returned} ${unitOf(d.itemId)}`},
     {title:'Issue References',render:(_:unknown,d:DeptIssueRow)=>d.refs.join(', ')}
    ]}/>
    {deptPage.pager}
    <div className="cs-notes"><p>{deptNote}</p></div>
   </Card>
   <Space wrap><Button onClick={()=>go({view:'report-issue',reportTab:'summary'})}>Back to Issue Report</Button></Space>
  </>}
 </div>
}
