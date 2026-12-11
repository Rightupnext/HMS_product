import React,{useState} from 'react';
import {DatePicker,Input,Select} from 'antd';
import {SearchOutlined} from '@ant-design/icons';
import dayjs from 'dayjs';
import {DataGrid,FilterBar,LinkCell,StatTiles,type Column} from '../../shared/ui';
import {useResource} from '../../shared/hooks/useResource';
import {dash,dateDash} from '../../shared/lib/format';
import {toOptions} from '../reference/api';
import type {AppointmentPrefill} from '../appointments/types';
import {followUpsApi} from './api';
import type {FollowUpRow,FollowUpStatus} from './types';

/** Follow-up Due List. "Schedule" opens Book Appointment pre-filled for the follow-up. */
export default function FollowUpDueList({onSchedule,onPatient}:{onSchedule:(p:AppointmentPrefill)=>void;onPatient:(id:string)=>void}){
 const [search,setSearch]=useState('');const [date,setDate]=useState('');const [status,setStatus]=useState<FollowUpStatus>();
 const list=useResource(()=>followUpsApi.list({search:search.trim(),date,status}),[search,date,status]);
 const filtered=!!(search||date||status);
 const columns:Column<FollowUpRow>[]=[
  {key:'patientId',title:'Patient ID'},
  {key:'patientName',title:'Patient',render:r=><LinkCell onClick={()=>onPatient(r.patientId)}>{r.patientName}</LinkCell>},
  {key:'dueDate',title:'Due Date',render:r=>dateDash(r.dueDate)},{key:'mobile',title:'Mobile',render:r=>dash(r.mobile)},{key:'doctor',title:'Doctor'},
  {key:'fromVisit',title:'From Visit'},{key:'advice',title:'Advice'},
  {key:'status',title:'Status',render:r=><span className={'fu-status '+r.status.toLowerCase().replace(' ','-')}>{r.status}</span>},
  {key:'action',title:'Action',render:r=>r.status==='Scheduled'?<span className="fu-scheduled" title="Appointment booked">{r.appointmentId}</span>:<button type="button" className="ip-discharge" onClick={()=>onSchedule({patientId:r.patientId,doctor:r.doctor,reason:r.advice!=='—'?`Follow-up: ${r.advice}`:'Follow-up review',followUpId:r.id})}>Schedule</button>},
 ];
 const s=list.data?.stats;
 return <div className="pl-list">
  <StatTiles items={[['Follow-ups listed',s?.listed??'–'],['Due today',s?.dueToday??'–']]}/>
  <FilterBar active={filtered} onClear={()=>{setSearch('');setDate('');setStatus(undefined)}}>
   <Input allowClear suffix={<SearchOutlined aria-hidden="true"/>} placeholder="Search patient ID, name, mobile or visit..." aria-label="Search follow-ups" value={search} onChange={e=>setSearch(e.target.value)}/>
   <DatePicker inputReadOnly placement="bottomLeft" placeholder="Date" format="DD MMM YYYY" aria-label="Filter by due date" value={date?dayjs(date):null} onChange={d=>setDate(d?d.format('YYYY-MM-DD'):'')}/>
   <Select showSearch optionFilterProp="label" allowClear placeholder="Status" aria-label="Filter by status" value={status} onChange={setStatus} options={toOptions(['Overdue','Due Today','Upcoming','Scheduled'])}/>
  </FilterBar>
  <DataGrid columns={columns} rows={list.data?.items??[]} rowKey={r=>r.id} loading={list.loading} tableClassName="fu-table" resetPageOn={`${search}|${date}|${status}`}
   empty={{title:'No follow-ups due',description:filtered?'No follow-up matches the selected search and filters.':'Follow-ups advised at earlier visits appear here.'}}/>
 </div>
}
