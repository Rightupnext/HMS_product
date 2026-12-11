import {useState} from 'react';
import {Card,DatePicker,Empty,Input,Select,Table,Tag} from 'antd';
import {SearchOutlined} from '@ant-design/icons';
import dayjs,{type Dayjs} from 'dayjs';
import {fmtDate} from '../storeData';
import {indentDepartments} from '../indentData';
import {ListFooter,inRange} from '../purchase/purchaseUi';
import {issueColor,issueStatuses,type IssueStatus,type StockIssue} from './txData';
import {MoreActions,hospitalCaption} from './txUi';
import StockIssueConfirm from './StockIssueConfirm';
import type {Indent} from '../indentData';
import type {TransactionStore} from './useTransactionStore';
import type {StoreNav} from '../CentralStoreWorkspace';

type Range=[Dayjs,Dayjs]|null;

export default function StockIssueList({store,indents,go}:{store:TransactionStore;indents:Indent[];go:StoreNav}){
 const [confirming,setConfirming]=useState<StockIssue|null>(null);
 const [query,setQuery]=useState(''),[range,setRange]=useState<Range>([dayjs('2026-10-01'),dayjs('2026-10-28')]),[department,setDepartment]=useState('All departments'),[status,setStatus]=useState<IssueStatus|'All'>('All');
 const rows=store.issues.filter(i=>(i.id+' '+i.indentId+' '+i.department).toLowerCase().includes(query.trim().toLowerCase())&&inRange(i.date,range)&&(department==='All departments'||i.department===department)&&(status==='All'||i.status===status)).sort((a,b)=>b.id.localeCompare(a.id));
 const confirm=(i:StockIssue)=>setConfirming(i);
 return <Card className="cs-card">
  <p className="cs-caption cs-list-caption">{hospitalCaption}</p>
  <div className="cs-filter-grid cs-indent-filters">
   <div className="cs-field"><label htmlFor="cs-iss-search">Search</label><Input id="cs-iss-search" allowClear prefix={<SearchOutlined aria-hidden="true"/>} placeholder="Issue ID, Indent ID or Department" value={query} onChange={e=>setQuery(e.target.value)}/></div>
   <div className="cs-field"><label htmlFor="cs-iss-range">Date Range</label><DatePicker.RangePicker inputReadOnly placement="bottomLeft" id={{start:'cs-iss-range'}} format="DD MMM YYYY" value={range} onChange={v=>setRange(v&&v[0]&&v[1]?[v[0],v[1]]:null)}/></div>
   <div className="cs-field"><label htmlFor="cs-iss-dept">Department</label><Select showSearch optionFilterProp="label" id="cs-iss-dept" value={department} onChange={setDepartment} options={['All departments',...indentDepartments].map(value=>({value,label:value}))}/></div>
   <div className="cs-field"><label htmlFor="cs-iss-status">Issue Status</label><Select showSearch optionFilterProp="label" id="cs-iss-status" value={status} onChange={setStatus} options={[{value:'All',label:'All statuses'},...issueStatuses.map(value=>({value,label:value}))]}/></div>
  </div>
  <p className="cs-caption cs-list-caption">Statuses: {issueStatuses.join(' · ')}</p>
  <Table className="cs-table" rowKey="id" dataSource={rows} pagination={false} scroll={{x:1000}} locale={{emptyText:<Empty description="No stock issues match the selected search and filters."/>}} columns={[
   {title:'Issue ID',dataIndex:'id',render:(v:string)=><strong>{v}</strong>},
   {title:'Indent ID',dataIndex:'indentId'},
   {title:'Department',dataIndex:'department'},
   {title:'Issue Date',render:(_:unknown,i:StockIssue)=>fmtDate(i.date)},
   {title:'Total Items',render:(_:unknown,i:StockIssue)=>new Set(i.lines.map(l=>l.itemId)).size},
   {title:'Issued By',dataIndex:'issuedBy'},
   {title:'Status',render:(_:unknown,i:StockIssue)=><Tag color={issueColor[i.status]}>{i.status}</Tag>},
   {title:'Actions',align:'center' as const,render:(_:unknown,i:StockIssue)=><MoreActions label={i.id} actions={[{key:'view',label:'View Details',onClick:()=>go({view:'issue-details',issueId:i.id})},...(i.status==='Draft'?[{key:'edit',label:'Edit Draft',onClick:()=>go({view:'issue-edit',issueId:i.id})},{key:'confirm',label:'Confirm Issue',onClick:()=>confirm(i)}]:[])]}/>}
  ]}/>
  <ListFooter count={rows.length} label="illustrative records"/>
  <div className="cs-notes"><p>⋮ Actions: View Details. Draft details provide Edit and Confirm Issue when permitted.</p></div>
  <StockIssueConfirm open={!!confirming} issueId={confirming?.id} indent={indents.find(i=>i.id===confirming?.indentId)} lines={confirming?.lines??[]} onCancel={()=>setConfirming(null)} onConfirm={()=>{if(confirming)store.confirmIssue(confirming.id);setConfirming(null)}}/>
 </Card>
}
