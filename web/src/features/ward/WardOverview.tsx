import React,{useState} from 'react';
import {App,Button} from 'antd';
import {DataGrid,LinkCell,PageActions,StatTiles,type Column} from '../../shared/ui';
import {useResource} from '../../shared/hooks/useResource';
import {tariff} from '../../shared/lib/format';
import {bedsApi,ipApi} from '../ip-registration/api';
import {DischargeDialog,TransferDialog} from '../ip-registration/BedDialogs';
import type {BedRow} from '../ip-registration/types';

/** Ward & Bed Overview: every bed with its occupancy, plus transfer and discharge. */
export default function WardOverview({onPatient}:{onPatient:(id:string)=>void}){
 const {message}=App.useApp();const [dialog,setDialog]=useState<'transfer'|'discharge'|null>(null);
 const beds=useResource(()=>bedsApi.overview(),[]);
 const admissions=useResource(()=>ipApi.list({}),[beds.data]);
 const active=(admissions.data?.items??[]).filter(r=>r.status==='Admitted'||r.status==='Critical');
 const done=(msg:string)=>{setDialog(null);message.success(msg);beds.reload()};
 const columns:Column<BedRow>[]=[
  {key:'ward',title:'Ward'},{key:'room',title:'Room'},{key:'type',title:'Type'},{key:'tariff',title:'Tariff',render:b=>tariff(b.tariff)},{key:'bed',title:'Bed'},
  {key:'status',title:'Status',render:b=><span className={'ward-status '+(b.occupant?'occupied':'vacant')}>{b.occupant?'OCCUPIED':'VACANT'}</span>},
  {key:'occupant',title:'Occupant Name',render:b=>b.occupant?<LinkCell onClick={()=>onPatient(b.occupant!.patientId)}>{b.occupant.patientId} - {b.occupant.patientName}</LinkCell>:''},
 ];
 const s=beds.data?.stats;
 return <>
  <PageActions><Button onClick={()=>setDialog('discharge')} disabled={!active.length}>Discharge</Button><Button className="pr-dark" onClick={()=>setDialog('transfer')} disabled={!active.length}>Transfer</Button></PageActions>
  <div className="pl-list">
   <StatTiles items={[['Total beds',s?.total??'–'],['Occupied',s?.occupied??'–'],['Vacant',s?.vacant??'–']]}/>
   <DataGrid columns={columns} rows={beds.data?.items??[]} rowKey={b=>b.id} loading={beds.loading} tableClassName="ward-table" empty={{title:'No beds configured',description:'Add wards, rooms and beds to start allocating admissions.'}}/>
  </div>
  {dialog==='transfer'&&<TransferDialog active={active} onClose={()=>setDialog(null)} onDone={done}/>}
  {dialog==='discharge'&&<DischargeDialog active={active} onClose={()=>setDialog(null)} onDone={done}/>}
 </>
}
