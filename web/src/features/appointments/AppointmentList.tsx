import React,{useState} from 'react';
import {App,Button,DatePicker,Input,Select} from 'antd';
import {PlusOutlined,SearchOutlined} from '@ant-design/icons';
import dayjs from 'dayjs';
import {DataGrid,FilterBar,LinkCell,PageActions,StatTiles,type Column} from '../../shared/ui';
import {useResource} from '../../shared/hooks/useResource';
import {dash,slot} from '../../shared/lib/format';
import {toOptions,useReference} from '../reference/api';
import {appointmentsApi} from './api';
import type {AppointmentRow,ApptStatus} from './types';

const statusOptions=toOptions(['Booked','Checked-in','Rescheduled','Cancelled']);

export default function AppointmentList({onBook,onReschedule,onPatient}:{onBook:()=>void;onReschedule:(id:string)=>void;onPatient:(id:string)=>void}){
 const {message}=App.useApp();const {doctors}=useReference();
 const [search,setSearch]=useState('');const [doctor,setDoctor]=useState<string>();const [date,setDate]=useState('');
 const [drafts,setDrafts]=useState<Record<string,ApptStatus>>({});const [busy,setBusy]=useState<string>();
 const list=useResource(()=>appointmentsApi.list({search:search.trim(),doctor,date}),[search,doctor,date]);
 const filtered=!!(search||doctor||date);
 async function update(r:AppointmentRow){
  const next=drafts[r.id]??r.status;
  if(next==='Rescheduled'){onReschedule(r.id);return}
  if(next===r.status)return;setBusy(r.id);
  try{await appointmentsApi.setStatus(r.id,next);setDrafts(({[r.id]:_done,...rest})=>rest);message.success(`${r.id} marked as ${next.toLowerCase()}.`);list.reload()}
  catch(e){message.error((e as Error).message)}finally{setBusy(undefined)}
 }
 const columns:Column<AppointmentRow>[]=[
  {key:'id',title:'Appointment No'},{key:'slot',title:'Slot',render:r=>slot(r.slot)},{key:'patientId',title:'Patient ID'},
  {key:'patientName',title:'Patient Name',render:r=><LinkCell onClick={()=>onPatient(r.patientId)}>{r.patientName}</LinkCell>},
  {key:'age',title:'Age',render:r=>r.age??'—'},{key:'mobile',title:'Mobile Number',render:r=>dash(r.mobile)},{key:'doctor',title:'Doctor Name'},{key:'reason',title:'Reason'},{key:'status',title:'Status'},
  {key:'action',title:'Action',className:'queue-action',render:r=>{const draft=drafts[r.id]??r.status;return <><Select showSearch optionFilterProp="label" size="small" aria-label={`New status for ${r.id}`} value={draft} onChange={v=>setDrafts(d=>({...d,[r.id]:v}))} options={statusOptions}/><Button size="small" className="pr-dark" loading={busy===r.id} disabled={draft===r.status&&draft!=='Rescheduled'} onClick={()=>update(r)}>Update</Button></>}},
 ];
 const s=list.data?.stats;
 return <>
  <PageActions><Button className="pr-dark" icon={<PlusOutlined aria-hidden="true"/>} onClick={onBook}>Book Appointment</Button></PageActions>
  <div className="pl-list">
   <StatTiles items={[['Total Appointments',s?.total??'–'],['Upcoming Appointments',s?.upcoming??'–'],['Checked-In Patients',s?.checkedIn??'–'],['Cancelled',s?.cancelled??'–']]}/>
   <FilterBar active={filtered} onClear={()=>{setSearch('');setDoctor(undefined);setDate('')}}>
    <Input allowClear suffix={<SearchOutlined aria-hidden="true"/>} placeholder="Search appointment no, patient ID, name or mobile..." aria-label="Search appointments" value={search} onChange={e=>setSearch(e.target.value)}/>
    <Select showSearch optionFilterProp="label" allowClear placeholder="Doctor" aria-label="Filter by doctor" value={doctor} onChange={setDoctor} options={toOptions(doctors)}/>
    <DatePicker inputReadOnly placement="bottomLeft" placeholder="Date" format="DD MMM YYYY" aria-label="Filter by date" value={date?dayjs(date):null} onChange={d=>setDate(d?d.format('YYYY-MM-DD'):'')}/>
   </FilterBar>
   <DataGrid columns={columns} rows={list.data?.items??[]} rowKey={r=>r.id} loading={list.loading} tableClassName="op-table appt-table" resetPageOn={`${search}|${doctor}|${date}`}
    empty={{title:'No appointments found',description:filtered?'No appointment matches the selected search and filters.':'No appointments have been booked yet.',actions:<Button className="pr-dark" onClick={onBook}>Book Appointment</Button>}}/>
  </div>
 </>
}
