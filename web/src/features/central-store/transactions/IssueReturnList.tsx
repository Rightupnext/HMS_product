import {useState} from 'react';
import {Card,DatePicker,Empty,Input,Select,Table,Tag} from 'antd';
import {SearchOutlined} from '@ant-design/icons';
import dayjs,{type Dayjs} from 'dayjs';
import {fmtDate} from '../storeData';
import {indentDepartments} from '../indentData';
import {ListFooter,inRange} from '../purchase/purchaseUi';
import {returnColor,returnReasons,returnStatuses,type IssueReturn,type ReturnStatus} from './txData';
import {MoreActions,hospitalCaption} from './txUi';
import type {TransactionStore} from './useTransactionStore';
import type {StoreNav} from '../CentralStoreWorkspace';

type Range=[Dayjs,Dayjs]|null;

export default function IssueReturnList({store,go}:{store:TransactionStore;go:StoreNav}){
 const [query,setQuery]=useState(''),[range,setRange]=useState<Range>([dayjs('2026-10-01'),dayjs('2026-10-28')]),[department,setDepartment]=useState('All departments'),[status,setStatus]=useState<ReturnStatus|'All'>('All');
 const rows=store.returns.filter(r=>(r.id+' '+r.issueId+' '+r.department).toLowerCase().includes(query.trim().toLowerCase())&&inRange(r.date,range)&&(department==='All departments'||r.department===department)&&(status==='All'||r.status===status)).sort((a,b)=>b.date.localeCompare(a.date)||a.time.localeCompare(b.time));
 return <Card className="cs-card">
  <p className="cs-caption cs-list-caption">{hospitalCaption}</p>
  <div className="cs-filter-grid cs-indent-filters">
   <div className="cs-field"><label htmlFor="cs-irt-search">Search</label><Input id="cs-irt-search" allowClear prefix={<SearchOutlined aria-hidden="true"/>} placeholder="Return ID, Issue ID or Department" value={query} onChange={e=>setQuery(e.target.value)}/></div>
   <div className="cs-field"><label htmlFor="cs-irt-range">Date Range</label><DatePicker.RangePicker inputReadOnly placement="bottomLeft" id={{start:'cs-irt-range'}} format="DD MMM YYYY" value={range} onChange={v=>setRange(v&&v[0]&&v[1]?[v[0],v[1]]:null)}/></div>
   <div className="cs-field"><label htmlFor="cs-irt-dept">Department</label><Select showSearch optionFilterProp="label" id="cs-irt-dept" value={department} onChange={setDepartment} options={['All departments',...indentDepartments].map(value=>({value,label:value}))}/></div>
   <div className="cs-field"><label htmlFor="cs-irt-status">Return Status</label><Select showSearch optionFilterProp="label" id="cs-irt-status" value={status} onChange={setStatus} options={[{value:'All',label:'All statuses'},...returnStatuses.map(value=>({value,label:value}))]}/></div>
  </div>
  <p className="cs-caption cs-list-caption">Statuses: {returnStatuses.join(' · ')}</p>
  <Table className="cs-table" rowKey="id" dataSource={rows} pagination={false} scroll={{x:1100}} locale={{emptyText:<Empty description="No issue returns match the selected search and filters."/>}} columns={[
   {title:'Return ID',dataIndex:'id',render:(v:string)=><strong>{v}</strong>},
   {title:'Original Issue ID',dataIndex:'issueId'},
   {title:'Department',dataIndex:'department'},
   {title:'Return Date',render:(_:unknown,r:IssueReturn)=>fmtDate(r.date)},
   {title:'Total Items',render:(_:unknown,r:IssueReturn)=>r.lines.length},
   {title:'Return Reason',width:180,render:(_:unknown,r:IssueReturn)=>returnReasons(r)},
   {title:'Received By',dataIndex:'receivedBy'},
   {title:'Status',render:(_:unknown,r:IssueReturn)=><Tag color={returnColor[r.status]}>{r.status}</Tag>},
   {title:'Actions',align:'center' as const,render:(_:unknown,r:IssueReturn)=><MoreActions label={r.id} actions={[{key:'view',label:'View Details',onClick:()=>go({view:'return-details',returnId:r.id})},...(r.status==='Pending Verification'?[{key:'verify',label:'Verify Return',onClick:()=>go({view:'return-details',returnId:r.id})}]:[]),...(r.status==='Draft'?[{key:'edit',label:'Edit Draft',onClick:()=>go({view:'return-edit',returnId:r.id})}]:[])]}/>}
  ]}/>
  <ListFooter count={rows.length} label="illustrative records"/>
  <div className="cs-notes"><p>⋮ Actions: View Details. Verification and draft editing are available within the relevant return details.</p></div>
 </Card>
}
