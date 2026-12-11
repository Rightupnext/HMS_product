import FrontTransferInbox from '../nursing/FrontTransferInbox';
import React,{useState} from 'react';
import {App,Button,DatePicker,Input,Select} from 'antd';
import {PlusOutlined,SearchOutlined} from '@ant-design/icons';
import dayjs from 'dayjs';
import {DataGrid,FilterBar,LinkCell,PageActions,StatTiles,type Column} from '../../shared/ui';
import {useResource} from '../../shared/hooks/useResource';
import {dateDash} from '../../shared/lib/format';
import {toOptions,useReference} from '../reference/api';
import {ipApi} from './api';
import {wards} from './local';
import {DischargeDialog,TransferDialog} from './BedDialogs';
import type {IpAdmissionRow,IpStatus} from './types';

const isActive=(r:IpAdmissionRow)=>r.status==='Admitted'||r.status==='Critical';

export default function IpAdmissionList({onNew,onPatient}:{onNew:()=>void;onPatient:(id:string)=>void}){
 const {modal,message}=App.useApp();const {doctors}=useReference();
 const [search,setSearch]=useState('');const [date,setDate]=useState('');const [ward,setWard]=useState<string>();const [doctor,setDoctor]=useState<string>();const [status,setStatus]=useState<IpStatus>();
 const [dialog,setDialog]=useState<{kind:'transfer'|'discharge';id?:string;bed?:string}|null>(null);
 const filters={search:search.trim(),date,ward,doctor,status};
 const list=useResource(()=>ipApi.list(filters),[search,date,ward,doctor,status]);
 const activeAll=useResource(()=>ipApi.list({}),[list.data]);
 const active=(activeAll.data?.items??[]).filter(isActive);
 const filtered=!!(search||date||ward||doctor||status);
 const clear=()=>{setSearch('');setDate('');setWard(undefined);setDoctor(undefined);setStatus(undefined)};
 const done=(msg:string)=>{setDialog(null);message.success(msg);list.reload()};
 function cancel(r:IpAdmissionRow){modal.confirm({title:`Cancel admission ${r.id}?`,content:`${r.patientName} · Bed ${r.bedLabel}. The admission will be cancelled and the bed released.`,okText:'Cancel admission',okButtonProps:{danger:true},cancelText:'Keep admission',
  onOk:async()=>{try{await ipApi.cancel(r.id);done(`Admission ${r.id} cancelled. Bed ${r.bedLabel} is now vacant.`)}catch(e){message.error((e as Error).message)}}})}
 const columns:Column<IpAdmissionRow>[]=[
  {key:'id',title:'Admission No'},{key:'visitId',title:'Visit ID'},{key:'patientId',title:'Patient ID'},
  {key:'patientName',title:'Patient Name',render:r=><LinkCell onClick={()=>onPatient(r.patientId)}>{r.patientName}</LinkCell>},
  {key:'age',title:'Age',render:r=>r.age??'—'},{key:'bedLabel',title:'Bed'},{key:'doctor',title:'Doctor Name'},
  {key:'admittedAt',title:'Admitted Date',render:r=>dateDash(r.admittedAt)},
  {key:'status',title:'Status',render:r=><span className={'ip-status '+r.status.toLowerCase()}>{r.status}</span>},
  {key:'action',title:'Action',className:'ipr-actions',render:r=>isActive(r)?<><button type="button" className="ip-discharge" onClick={()=>setDialog({kind:'discharge',id:r.id})}>Discharge</button><button type="button" className="op-cancel" onClick={()=>cancel(r)}>Cancel</button></>:<span className="ip-none">—</span>},
 ];
 const s=list.data?.stats;
 return <>
  <PageActions><Button onClick={()=>setDialog({kind:'transfer'})} disabled={!active.length}>Transfer</Button><Button className="pr-dark" icon={<PlusOutlined aria-hidden="true"/>} onClick={onNew}>New IP Admission</Button></PageActions>
  <div className="pl-list">
   <StatTiles items={[['Total IP Admissions',s?.total??'–'],['Currently Admitted',s?.admitted??'–'],['Critical Patients',s?.critical??'–']]}/>
   <FilterBar active={filtered} onClear={clear}>
    <Input allowClear suffix={<SearchOutlined aria-hidden="true"/>} placeholder="Search admission no, visit ID, patient ID or name..." aria-label="Search IP admissions" value={search} onChange={e=>setSearch(e.target.value)}/>
    <DatePicker inputReadOnly placement="bottomLeft" placeholder="Admitted Date" format="DD MMM YYYY" aria-label="Filter by admitted date" value={date?dayjs(date):null} onChange={d=>setDate(d?d.format('YYYY-MM-DD'):'')}/>
    <Select showSearch optionFilterProp="label" allowClear placeholder="Ward / Bed" aria-label="Filter by ward" value={ward} onChange={setWard} options={wards.map(w=>({value:w.code,label:w.name}))}/>
    <Select showSearch optionFilterProp="label" allowClear placeholder="Doctor" aria-label="Filter by doctor" value={doctor} onChange={setDoctor} options={toOptions(doctors)}/>
    <Select showSearch optionFilterProp="label" allowClear placeholder="Admission Status" aria-label="Filter by admission status" value={status} onChange={setStatus} options={toOptions(['Admitted','Critical','Discharged','Cancelled'])}/>
   </FilterBar>
   <DataGrid columns={columns} rows={list.data?.items??[]} rowKey={r=>r.id} rowClassName={r=>r.status==='Cancelled'?'op-cancelled':undefined} loading={list.loading} tableClassName="ip-table" resetPageOn={JSON.stringify(filters)}
    empty={{title:'No IP admissions found',description:filtered?'No admission matches the selected search and filters.':'No inpatient admissions have been recorded yet.',actions:<Button className="pr-dark" onClick={onNew}>New IP Admission</Button>}}/>
  </div>
  <FrontTransferInbox version={list.data} onReview={(id,bed)=>setDialog({kind:'transfer',id,bed})}/>
  {dialog?.kind==='transfer'&&<TransferDialog active={active} initialId={dialog.id} initialBed={dialog.bed} onClose={()=>setDialog(null)} onDone={done}/>}
  {dialog?.kind==='discharge'&&<DischargeDialog active={active} initialId={dialog.id} onClose={()=>setDialog(null)} onDone={done}/>}
 </>
}
