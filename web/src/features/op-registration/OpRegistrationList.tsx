import React,{useState} from 'react';
import {App,Button,DatePicker,Dropdown,Input,Select} from 'antd';
import {EllipsisOutlined,PlusOutlined,SearchOutlined} from '@ant-design/icons';
import dayjs from 'dayjs';
import {DataGrid,FilterBar,LinkCell,PageActions,StatTiles,type Column} from '../../shared/ui';
import {useResource} from '../../shared/hooks/useResource';
import {money} from '../../shared/lib/format';
import {toOptions,useReference} from '../reference/api';
import {opVisitsApi} from './api';
import type {OpStatus,OpVisitRow} from './types';

export default function OpRegistrationList({onNew,onPatient}:{onNew:()=>void;onPatient:(id:string,target:'profile'|'visits')=>void}){
 const {modal,message}=App.useApp();const {doctors,departments}=useReference();
 const [search,setSearch]=useState('');const [date,setDate]=useState('');const [department,setDepartment]=useState<string>();const [doctor,setDoctor]=useState<string>();const [status,setStatus]=useState<OpStatus>();
 const filters={search:search.trim(),date,department,doctor,status};
 const list=useResource(()=>opVisitsApi.list(filters),[search,date,department,doctor,status]);
 const filtered=!!(search||date||department||doctor||status);
 const clear=()=>{setSearch('');setDate('');setDepartment(undefined);setDoctor(undefined);setStatus(undefined)};
 function cancel(r:OpVisitRow){modal.confirm({title:`Cancel OP visit ${r.id}?`,content:`${r.patientName} · Token ${r.token}. The visit will be marked as cancelled.`,okText:'Cancel visit',okButtonProps:{danger:true},cancelText:'Keep visit',
  onOk:async()=>{try{await opVisitsApi.setStatus(r.id,'Cancelled');message.success(`OP visit ${r.id} cancelled.`);list.reload()}catch(e){message.error((e as Error).message)}}})}
 const columns:Column<OpVisitRow>[]=[
  {key:'id',title:'Visit ID'},{key:'patientId',title:'Patient ID'},{key:'token',title:<>Token<br/>Number</>},
  {key:'patientName',title:'Patient Name',render:r=><LinkCell onClick={()=>onPatient(r.patientId,'profile')}>{r.patientName}</LinkCell>},
  {key:'age',title:'Age',render:r=>r.age??'—'},{key:'doctor',title:'Doctor Name'},{key:'time',title:'Time'},
  {key:'fee',title:'Fee Amount',render:r=>money(r.fee)},{key:'status',title:'Status'},
  {key:'labBill',title:'Lab Bill',render:r=>money(r.labBill)},{key:'serviceBill',title:'Service Bill',render:r=>money(r.serviceBill)},{key:'otherAmount',title:'Other Amount',render:r=>money(r.otherAmount)},
  {key:'billStatus',title:'Bill Status',render:r=><span className={'op-bill '+r.billStatus.toLowerCase()}>{r.billStatus}</span>},
  {key:'actions',title:'Actions',srOnlyTitle:true,className:'pl-actions op-actions',render:r=><><Dropdown trigger={['click']} placement="bottomRight" menu={{items:[{key:'profile',label:'View patient profile'},{key:'visits',label:'Visit history'}],onClick:({key})=>onPatient(r.patientId,key as 'profile'|'visits')}}><Button type="text" size="small" aria-label={`Actions for ${r.id}`} icon={<EllipsisOutlined aria-hidden="true"/>}/></Dropdown>{r.status==='Waiting'?<button type="button" className="op-cancel" onClick={()=>cancel(r)}>Cancel</button>:<span className="op-cancel-placeholder"/>}</>},
 ];
 const s=list.data?.stats;
 return <>
  <PageActions><Button className="pr-dark" icon={<PlusOutlined aria-hidden="true"/>} onClick={onNew}>New OP Registration</Button></PageActions>
  <div className="pl-list">
   <StatTiles items={[['Total OP Registrations',s?.total??'–'],['Waiting Patients',s?.waiting??'–'],['In Consulting',s?.inConsulting??'–'],['Completed',s?.completed??'–']]}/>
   <FilterBar active={filtered} onClear={clear}>
    <Input allowClear suffix={<SearchOutlined aria-hidden="true"/>} placeholder="Search Visit ID, Patient ID, Name, Mobile Number..." aria-label="Search OP registrations" value={search} onChange={e=>setSearch(e.target.value)}/>
    <DatePicker inputReadOnly placement="bottomLeft" placeholder="Date" format="DD MMM YYYY" aria-label="Filter by date" value={date?dayjs(date):null} onChange={d=>setDate(d?d.format('YYYY-MM-DD'):'')}/>
    <Select showSearch optionFilterProp="label" allowClear placeholder="Department" aria-label="Filter by department" value={department} onChange={setDepartment} options={toOptions(departments)}/>
    <Select showSearch optionFilterProp="label" allowClear placeholder="Doctor" aria-label="Filter by doctor" value={doctor} onChange={setDoctor} options={toOptions(doctors)}/>
    <Select showSearch optionFilterProp="label" allowClear placeholder="Visit Status" aria-label="Filter by visit status" value={status} onChange={setStatus} options={toOptions(['Waiting','In Consulting','Completed','Cancelled'])}/>
   </FilterBar>
   <DataGrid columns={columns} rows={list.data?.items??[]} rowKey={r=>r.id} rowClassName={r=>r.status==='Cancelled'?'op-cancelled':undefined} loading={list.loading} tableClassName="op-table" resetPageOn={JSON.stringify(filters)}
    empty={{title:'No OP registrations found',description:filtered?'No visit matches the selected search and filters.':'No OP visits have been registered yet.',actions:<Button className="pr-dark" onClick={onNew}>New OP Registration</Button>}}/>
  </div>
 </>
}
