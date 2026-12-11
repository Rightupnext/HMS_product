import React,{useState} from 'react';
import {Button,DatePicker,Dropdown,Input} from 'antd';
import {EllipsisOutlined,PlusOutlined,SearchOutlined} from '@ant-design/icons';
import type {Dayjs} from 'dayjs';
import {DataGrid,FilterBar,LinkCell,PageActions,StatTiles,type Column} from '../../shared/ui';
import {useResource} from '../../shared/hooks/useResource';
import {dash,dateShort} from '../../shared/lib/format';
import {todayIso} from '../../shared/lib/storage';
import {patientsApi} from './api';
import type {DirectoryPatient} from './types';

export type PatientTarget='profile'|'history'|'consultations'|'documents';

export default function PatientList({frontOfficeOnly=false,onOpen,onRegister,onQuick}:{frontOfficeOnly?:boolean;onOpen:(p:DirectoryPatient,target:PatientTarget)=>void;onRegister:()=>void;onQuick:()=>void}){
 const [search,setSearch]=useState('');const [range,setRange]=useState<[Dayjs|null,Dayjs|null]|null>(null);
 const from=range?.[0]?.format('YYYY-MM-DD');const to=range?.[1]?.format('YYYY-MM-DD');
 const all=useResource(()=>patientsApi.list(),[]);
 const rows=useResource(()=>patientsApi.list({search:search.trim(),from,to}),[search,from,to]);
 const filtered=!!(search||from||to);
 const columns:Column<DirectoryPatient>[]=[
  {key:'id',title:'Patient ID'},
  {key:'name',title:'Patient name',render:p=><LinkCell onClick={()=>onOpen(p,'profile')}>{p.name}</LinkCell>},
  {key:'age',title:'Age',render:p=>`${p.age} Y`},{key:'sex',title:'Gender'},
  {key:'mobile',title:'Mobile number',render:p=>dash(p.mobile)},{key:'bloodGroup',title:'Blood group',render:p=>dash(p.bloodGroup)},
  {key:'registered',title:'Registered date',render:p=>p.registered?dateShort(p.registered):'—'},
  {key:'actions',title:'Actions',className:'pl-actions',render:p=><Dropdown trigger={['click']} placement="bottomRight" menu={{items:[{key:'profile',label:'View profile'},{key:'history',label:'Medical history'},{key:'consultations',label:'Consultation history'},{key:'documents',label:'Documents'}].filter(item=>!frontOfficeOnly||item.key==='profile'),onClick:({key})=>onOpen(p,key as PatientTarget)}}><Button type="text" size="small" aria-label={`Actions for ${p.name}`} icon={<EllipsisOutlined aria-hidden="true"/>}/></Dropdown>},
 ];
 return <>
  {frontOfficeOnly&&<PageActions><Button onClick={onQuick}>Quick register</Button><Button className="pr-dark" icon={<PlusOutlined aria-hidden="true"/>} onClick={onRegister}>Register New Patient</Button></PageActions>}
  <div className="pl-list">
   <StatTiles items={[['Total patients',all.data?.length??'–'],['Registered today',all.data?all.data.filter(p=>p.registered===todayIso()).length:'–']]}/>
   <FilterBar active={filtered} onClear={()=>{setSearch('');setRange(null)}}>
    <Input allowClear prefix={<SearchOutlined aria-hidden="true"/>} placeholder="Search by patient ID, name or mobile" aria-label="Search patient records" value={search} onChange={e=>setSearch(e.target.value)}/>
    <DatePicker.RangePicker inputReadOnly placement="bottomLeft" aria-label="Registered date range" placeholder={['Date range','']} format="DD MMM YYYY" value={range} onChange={v=>setRange(v)} className="pl-range"/>
   </FilterBar>
   <DataGrid columns={columns} rows={rows.data??[]} rowKey={p=>p.id} loading={rows.loading} resetPageOn={`${search}|${from}|${to}`}
    empty={{title:'Patient Search · No Results',description:'No patient matches the entered name, patient ID or mobile number.',actions:frontOfficeOnly?<Button onClick={onQuick}>Quick register</Button>:undefined}}/>
  </div>
 </>
}
