import {useState} from 'react';
import {Button,Card,DatePicker,Empty,Input,Select,Space,Table,Tag} from 'antd';
import {SearchOutlined} from '@ant-design/icons';
import dayjs,{type Dayjs} from 'dayjs';
import {fmtDate} from './storeData';
import {indentDepartments,indentStatuses,statusColor,type Indent,type IndentStatus} from './indentData';
import type {StoreNav} from './CentralStoreWorkspace';

type Range=[Dayjs,Dayjs]|null;
const defaultRange:Range=[dayjs('2026-10-24'),dayjs('2026-10-28')];

export default function IndentList({indents,go,onSubmit}:{indents:Indent[];go:StoreNav;onSubmit:(id:string)=>void}){
 const [query,setQuery]=useState(''),[range,setRange]=useState<Range>(defaultRange),[department,setDepartment]=useState('All departments'),[status,setStatus]=useState<'All'|IndentStatus>('All');
 const rows=indents.filter(i=>(i.id+' '+i.department).toLowerCase().includes(query.trim().toLowerCase())&&(department==='All departments'||i.department===department)&&(status==='All'||i.status===status)&&(!range||(i.date>=range[0].format('YYYY-MM-DD')&&i.date<=range[1].format('YYYY-MM-DD')))).sort((a,b)=>b.id.localeCompare(a.id));
 const link=(label:string,onClick:()=>void,danger=false)=><Button type="link" danger={danger} size="small" onClick={onClick}>{label}</Button>;
 return <Card className="cs-card">
  <p className="cs-caption">Illustrative workflow records · Staff and dates are demonstration data.</p>
  <div className="cs-filter-grid cs-indent-filters">
   <div className="cs-field"><label htmlFor="cs-indent-search">Indent ID / Department</label><Input id="cs-indent-search" allowClear prefix={<SearchOutlined aria-hidden="true"/>} placeholder="Search indent or department" value={query} onChange={e=>setQuery(e.target.value)}/></div>
   <div className="cs-field"><label htmlFor="cs-indent-range">Date Range</label><DatePicker.RangePicker inputReadOnly placement="bottomLeft" id={{start:'cs-indent-range'}} format="DD MMM YYYY" value={range} onChange={v=>setRange(v&&v[0]&&v[1]?[v[0],v[1]]:null)}/></div>
   <div className="cs-field"><label htmlFor="cs-indent-dept">Department</label><Select showSearch optionFilterProp="label" id="cs-indent-dept" value={department} onChange={setDepartment} options={['All departments',...indentDepartments].map(value=>({value,label:value}))}/></div>
   <div className="cs-field"><label htmlFor="cs-indent-status">Status</label><Select showSearch optionFilterProp="label" id="cs-indent-status" value={status} onChange={setStatus} options={[{value:'All',label:'All statuses'},...indentStatuses.map(value=>({value,label:value}))]}/></div>
  </div>
  <Space wrap className="cs-chip-row">{(['All',...indentStatuses] as const).map(s=><Button key={s} type={status===s?'primary':'default'} aria-pressed={status===s} onClick={()=>setStatus(s)}>{s==='All'?'All Indents':s}</Button>)}</Space>
  <Table className="cs-table" rowKey="id" dataSource={rows} pagination={false} scroll={{x:1180}} locale={{emptyText:<Empty description="No indents match the selected search and filters."/>}} columns={[
   {title:'Indent ID',dataIndex:'id',render:(v:string)=><strong>{v}</strong>},
   {title:'Request Date',render:(_:unknown,i:Indent)=>fmtDate(i.date)},
   {title:'Department',dataIndex:'department'},
   {title:'Requested By',dataIndex:'requestedBy'},
   {title:'Items Count',render:(_:unknown,i:Indent)=>i.items.length},
   {title:'Priority',dataIndex:'priority'},
   {title:'Required By',render:(_:unknown,i:Indent)=>fmtDate(i.requiredBy)},
   {title:'Status',render:(_:unknown,i:Indent)=><Tag color={statusColor[i.status]}>{i.status}</Tag>},
   {title:'Actions',width:230,render:(_:unknown,i:Indent)=><Space size={0} wrap className="cs-link-actions">{link('View Details',()=>go({view:'indent-details',indentId:i.id}))}{i.status==='Draft'&&<>{link('Edit',()=>go({view:'indent-edit',indentId:i.id}))}{link('Submit',()=>onSubmit(i.id))}{link('Delete Draft',()=>go({view:'indent-delete',indentId:i.id}),true)}</>}</Space>}
  ]}/>
  <div className="cs-table-footer"><span>Showing {rows.length} illustrative indents · Page 1 of 1</span><Space><Button disabled>Previous</Button><Button disabled>Next</Button></Space></div>
  <div className="cs-notes"><p>Edit, Submit and Delete Draft are available for Draft records only, subject to permissions. Submitted requests are read-only for requesters.</p></div>
 </Card>
}
