import React,{useState} from 'react';
import {App,Button,Input,Select} from 'antd';
import {SearchOutlined} from '@ant-design/icons';
import {DataGrid,FilterBar,StatTiles,type Column} from '../../shared/ui';
import {useResource} from '../../shared/hooks/useResource';
import {money} from '../../shared/lib/format';
import {toOptions,useReference} from '../reference/api';
import {opVisitsApi} from '../op-registration/api';
import type {OpStatus,OpVisitRow} from '../op-registration/types';

const statuses:{value:Exclude<OpStatus,'Cancelled'>;label:string}[]=[{value:'Waiting',label:'Waiting'},{value:'In Consulting',label:'In consulting'},{value:'Completed',label:'Completed'}];

/** Token & Queue Management: move OP visits between waiting, in consulting and completed. */
export default function QueueManagement({queueVersion}:{queueVersion?:unknown}){
 const {message}=App.useApp();const {doctors}=useReference();
 const [search,setSearch]=useState('');const [doctor,setDoctor]=useState<string>();const [drafts,setDrafts]=useState<Record<string,OpStatus>>({});const [busy,setBusy]=useState<string>();
 const list=useResource(()=>opVisitsApi.list({search:search.trim(),doctor,excludeCancelled:true}),[search,doctor,queueVersion]);
 const rows=[...(list.data?.items??[])].sort((a,b)=>a.date.localeCompare(b.date)||a.token.localeCompare(b.token));
 async function update(r:OpVisitRow){
  const next=drafts[r.id];if(!next||next===r.status)return;setBusy(r.id);
  try{await opVisitsApi.setStatus(r.id,next);setDrafts(({[r.id]:_done,...rest})=>rest);message.success(`${r.patientName} (${r.token}) moved to ${next.toLowerCase()}.`);list.reload()}
  catch(e){message.error((e as Error).message)}finally{setBusy(undefined)}
 }
 const columns:Column<OpVisitRow>[]=[
  {key:'id',title:'Visit ID'},{key:'patientId',title:'Patient ID'},{key:'token',title:'Token Number'},{key:'patientName',title:'Patient Name'},
  {key:'age',title:'Age',render:r=>r.age??'—'},{key:'doctor',title:'Doctor Name'},{key:'time',title:'Time'},{key:'fee',title:'Fee Amount',render:r=>money(r.fee)},{key:'status',title:'Status'},
  {key:'action',title:'Action',className:'queue-action',render:r=>{const draft=drafts[r.id]??r.status;return <><Select showSearch optionFilterProp="label" size="small" aria-label={`New status for ${r.patientName}`} value={draft} onChange={v=>setDrafts(d=>({...d,[r.id]:v}))} options={statuses}/><Button size="small" className="pr-dark" loading={busy===r.id} disabled={draft===r.status} onClick={()=>update(r)}>Update</Button></>}},
 ];
 const s=list.data?.stats;
 return <div className="pl-list">
  <StatTiles items={[['In Queue',s?.waiting??'–'],['In Consulting',s?.inConsulting??'–'],['Completed Patient',s?.completed??'–']]}/>
  <FilterBar active={!!(search||doctor)} onClear={()=>{setSearch('');setDoctor(undefined)}}>
   <Input allowClear suffix={<SearchOutlined aria-hidden="true"/>} placeholder="Search visit ID, token, patient ID or name..." aria-label="Search queue" value={search} onChange={e=>setSearch(e.target.value)}/>
   <Select showSearch optionFilterProp="label" allowClear placeholder="Doctor" aria-label="Filter by doctor" value={doctor} onChange={setDoctor} options={toOptions(doctors)}/>
  </FilterBar>
  <DataGrid columns={columns} rows={rows} rowKey={r=>r.id} loading={list.loading} tableClassName="op-table queue-table" resetPageOn={`${search}|${doctor}`}
   empty={{title:'No patients in the queue',description:search||doctor?'No visit matches the selected search and doctor.':'OP visits appear here once they are registered.'}}/>
 </div>
}
