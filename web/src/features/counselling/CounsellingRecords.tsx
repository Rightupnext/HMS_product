import React,{useState} from 'react';
import {Button,DatePicker,Input} from 'antd';
import {PlusOutlined,SearchOutlined} from '@ant-design/icons';
import dayjs from 'dayjs';
import {DataGrid,FilterBar,LinkCell,PageActions,type Column} from '../../shared/ui';
import {useResource} from '../../shared/hooks/useResource';
import {dateTimeDash} from '../../shared/lib/format';
import {counsellingApi} from './api';
import {sessionLabels,type CounsellingRecord} from './types';

export default function CounsellingRecords({onAdd,onPatient}:{onAdd:()=>void;onPatient:(id:string)=>void}){
 const [search,setSearch]=useState('');const [date,setDate]=useState('');
 const list=useResource(()=>counsellingApi.list({search:search.trim(),date}),[search,date]);
 const filtered=!!(search||date);
 const columns:Column<CounsellingRecord>[]=[
  {key:'patientId',title:'Patient ID'},
  {key:'patientName',title:'Patient',render:r=><LinkCell onClick={()=>onPatient(r.patientId)}>{r.patientName}</LinkCell>},
  {key:'session',title:'Session',render:r=>sessionLabels[r.session].short},
  {key:'notes',title:'Notes',className:'cs-notes',render:r=><span title={r.notes}>{r.notes}</span>},
  {key:'sessionAt',title:'Date',render:r=>dateTimeDash(r.sessionAt)},{key:'counsellor',title:'Counsellor'},
 ];
 return <>
  <PageActions><Button className="pr-dark" icon={<PlusOutlined aria-hidden="true"/>} onClick={onAdd}>Add new record</Button></PageActions>
  <div className="pl-list">
   <FilterBar active={filtered} onClear={()=>{setSearch('');setDate('')}}>
    <Input allowClear suffix={<SearchOutlined aria-hidden="true"/>} placeholder="Search patient ID, name, notes or counsellor..." aria-label="Search counselling records" value={search} onChange={e=>setSearch(e.target.value)}/>
    <DatePicker inputReadOnly placement="bottomLeft" placeholder="Date" format="DD MMM YYYY" aria-label="Filter by date" value={date?dayjs(date):null} onChange={d=>setDate(d?d.format('YYYY-MM-DD'):'')}/>
   </FilterBar>
   <DataGrid columns={columns} rows={list.data??[]} rowKey={r=>r.id} loading={list.loading} tableClassName="cs-table" resetPageOn={`${search}|${date}`}
    empty={{title:filtered?'No matching counselling records':'No counselling records yet',description:filtered?'No session matches the selected search and date.':'Counselling sessions appear here once they are recorded.',actions:<Button className="pr-dark" onClick={onAdd}>Add new record</Button>}}/>
  </div>
 </>
}
