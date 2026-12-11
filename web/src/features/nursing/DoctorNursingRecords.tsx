import DoctorNursingDocumentation from './DoctorNursingDocumentation';
import DoctorCareOrders from './DoctorCareOrders';
import React,{useEffect,useRef,useState} from 'react';
import {Alert,Button,Card,Table} from 'antd';
import {api} from '../../shared/api/http';
import {serverMode} from '../../shared/api/dataSource';
import {measurements,type NursingRecord} from './service';
export default function DoctorNursingRecords({patientNo,encounterNo}:{patientNo:string;encounterNo:string}){
 const[rows,setRows]=useState<NursingRecord[]>([]),[error,setError]=useState(''),[loading,setLoading]=useState(false),request=useRef(0);
 async function load(){const current=++request.current;setLoading(true);setError('');try{const rows=await api.get<NursingRecord[]>('/doctor/nursing/records',{patientNo,encounterNo});if(current===request.current)setRows(rows)}catch(e){if(current===request.current)setError((e as Error).message)}finally{if(current===request.current)setLoading(false)}}
 useEffect(()=>{setRows([]);if(serverMode)void load();return()=>{request.current++}},[patientNo,encounterNo]);
 if(!serverMode)return null;
 return <><DoctorCareOrders patientNo={patientNo} encounterNo={encounterNo}/><Card title="Nursing observations — read only" extra={<Button size="small" onClick={load}>Refresh nursing records</Button>}>{error?<Alert type="error" title={error}/>:<Table size="small" loading={loading} rowKey="id" dataSource={rows} pagination={{showTotal:(total:number,range:[number,number])=>`Showing ${range[0]}–${range[1]} of ${total} records`,pageSize:5}} scroll={{x:650}} columns={[{title:'Measured / assessed',render:(_,r)=>new Date(r.data.measuredAt).toLocaleString('en-IN')},{title:'Nursing record',render:(_,r)=>r.kind==='vitals'?measurements.filter(([k])=>r.data[k]!=null).map(([k,l,u])=>`${l}: ${r.data[k]} ${u}`).join(' · '):`${r.data.type}: ${r.data.observations} ${r.data.findings}`},{title:'Recorded by',dataIndex:'recordedName'},{title:'Revision',dataIndex:'revision'}]}/>}</Card><DoctorNursingDocumentation patientNo={patientNo} encounterNo={encounterNo}/></>;
}
