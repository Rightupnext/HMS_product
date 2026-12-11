import React,{useState} from 'react';
import {Button,DatePicker,Input,Select} from 'antd';
import {SearchOutlined} from '@ant-design/icons';
import dayjs from 'dayjs';
import {DataGrid,FilterBar,LinkCell,StatTiles,type Column} from '../../shared/ui';
import {useResource} from '../../shared/hooks/useResource';
import {dash,dateDash} from '../../shared/lib/format';
import {toOptions,useReference} from '../reference/api';
import {followUpsApi} from './api';
import {ScheduleFollowUpDialog} from './FollowUpDialogs';
import type {FollowUpRow,FollowUpStatus} from './types';

export type FollowUpView='due'|'recall'|'doctor'|'reminders'|'tasks';
export const followUpTabs:[FollowUpView,string][]=[['due','Follow-up Due List'],['recall','Patient Recall'],['doctor','Doctor Follow-up'],['reminders','Appointment Reminders'],['tasks','Follow-up Tasks']];
const statuses:FollowUpStatus[]=['Overdue','Due Today','Upcoming','Scheduled'];
const slug=(s:string)=>s.toLowerCase().replace(/ /g,'-');

export const StatusText=({value}:{value:string})=><span className={'fu-status '+slug(value)}>{value}</span>;

/** Dark-pill tab strip shared by the follow-up lists. */
export function FollowUpTabs({view,onChange}:{view:FollowUpView;onChange:(v:FollowUpView)=>void}){
 return <nav className="fu-tabs" aria-label="Follow-up views">{followUpTabs.map(([k,label])=><Button key={k} className={k===view?'active':''} aria-current={k===view?'page':undefined} onClick={()=>onChange(k)}>{label}</Button>)}</nav>
}

type Props={view:FollowUpView;user:string;onView:(v:FollowUpView)=>void;onDetail:(id:string)=>void;onPatient:(id:string)=>void};

/** Follow-up workspace lists: Due List, Patient Recall, Doctor Follow-up, Appointment Reminders and Follow-up Tasks. */
export default function FollowUpLists({view,user,onDetail,onPatient}:Props){
 const {doctors}=useReference();
 const [search,setSearch]=useState('');const [date,setDate]=useState('');const [status,setStatus]=useState<FollowUpStatus>();const [doctor,setDoctor]=useState<string>();
 const [scheduling,setScheduling]=useState<FollowUpRow|null>(null);
 const list=useResource(()=>followUpsApi.list({search:search.trim(),date,status,doctor}),[search,date,status,doctor]);
 const filtered=!!(search||date||status||doctor);
 const patientId:Column<FollowUpRow>={key:'patientId',title:'Patient ID'};
 const patient:Column<FollowUpRow>={key:'patientName',title:'Patient',render:r=><LinkCell onClick={()=>onPatient(r.patientId)}>{r.patientName}</LinkCell>};
 const mobile:Column<FollowUpRow>={key:'mobile',title:'Mobile',render:r=>dash(r.mobile)};
 const due=(title:string):Column<FollowUpRow>=>({key:'dueDate',title,render:r=>dateDash(r.dueDate)});
 const status_:Column<FollowUpRow>={key:'status',title:'Status',render:r=><StatusText value={r.status}/>};
 const view_:Column<FollowUpRow>={key:'action',title:'Action',render:r=><button type="button" className={'fu-action '+slug(r.status)} onClick={()=>onDetail(r.id)}>View</button>};
 const columns:Record<FollowUpView,Column<FollowUpRow>[]>={
  due:[patientId,patient,due('Due Date'),mobile,{key:'doctor',title:'Doctor'},{key:'fromVisit',title:'From Visit'},{key:'advice',title:'Advice'},status_,
   {key:'action',title:'Action',render:r=>r.status==='Scheduled'?<span className="fu-scheduled" title="Appointment booked">{r.appointmentId}</span>:<button type="button" className="fu-action" onClick={()=>setScheduling(r)}>Schedule</button>}],
  recall:[patientId,patient,mobile,due('Recall Date'),{key:'advice',title:'Recall Reason'},{key:'priority',title:'Priority'},status_,view_],
  doctor:[patientId,patient,{key:'fromVisit',title:'From Visit'},due('Due Date'),{key:'advice',title:'Advice'},status_,view_],
  reminders:[patientId,patient,mobile,due('Follow-up Date'),{key:'doctor',title:'Doctor'},{key:'reminderStatus',title:'Status',render:r=><StatusText value={r.reminderStatus}/>},view_],
  tasks:[patientId,patient,{key:'doctor',title:'Doctor'},due('Due Date'),{key:'priority',title:'Priority'},{key:'taskStatus',title:'Status',render:r=><StatusText value={r.taskStatus}/>},view_],
 };
 const s=list.data?.stats;
 return <div className="pl-list">
  <StatTiles items={[['Follow-ups listed',s?.listed??'–'],['Due today',s?.dueToday??'–']]}/>
  <FilterBar active={filtered} onClear={()=>{setSearch('');setDate('');setStatus(undefined);setDoctor(undefined)}}>
   <Input allowClear suffix={<SearchOutlined aria-hidden="true"/>} placeholder={view==='due'?'Search patient ID, name, mobile or visit...':'Search patient name, UHID, mobile or visit number...'} aria-label="Search follow-ups" value={search} onChange={e=>setSearch(e.target.value)}/>
   {view==='due'&&<DatePicker inputReadOnly placement="bottomLeft" placeholder="Date" format="DD MMM YYYY" aria-label="Filter by due date" value={date?dayjs(date):null} onChange={d=>setDate(d?d.format('YYYY-MM-DD'):'')}/>}
   <Select showSearch optionFilterProp="label" allowClear placeholder={view==='due'?'Status':'All Follow-up Status'} aria-label="Filter by status" value={status} onChange={setStatus} options={toOptions(statuses)}/>
   {view!=='due'&&<Select showSearch optionFilterProp="label" allowClear placeholder="All Doctors" aria-label="Filter by doctor" value={doctor} onChange={setDoctor} options={toOptions(doctors)}/>}
  </FilterBar>
  <DataGrid columns={columns[view]} rows={list.data?.items??[]} rowKey={r=>r.id} loading={list.loading} tableClassName="fu-table" resetPageOn={`${view}|${search}|${date}|${status}|${doctor}`}
   empty={{title:'No follow-ups found',description:filtered?'No follow-up matches the selected search and filters.':'Follow-ups advised at earlier visits appear here.'}}/>
  {scheduling&&<ScheduleFollowUpDialog row={scheduling} user={user} onClose={()=>setScheduling(null)} onSaved={()=>{setScheduling(null);list.reload()}}/>}
 </div>
}
