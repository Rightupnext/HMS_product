import {useEffect,useRef,useState} from 'react';
import {Select,Spin} from 'antd';
import {api} from '../api/http';
import {serverMode} from '../api/dataSource';
import {directoryPatients} from '../../features/patients/patientRecords';
type Option={value:string;label:string;name:string;mobile:string};
export default function PatientSearchSelect({value,onChange,onSelect}:{value?:string;onChange?:(id:string)=>void;onSelect?:(patient:{id:string;name:string;mobile:string})=>void}){
 const [search,setSearch]=useState(''),[options,setOptions]=useState<Option[]>([]),[loading,setLoading]=useState(false),[error,setError]=useState('');const serial=useRef(0);
 useEffect(()=>{const ticket=++serial.current;const t=setTimeout(async()=>{setLoading(true);try{const rows=serverMode?await api.get<{id:string;name:string;mobile:string}[]>('/pharmacy/patients',{search:search||value}):directoryPatients.filter(p=>!search||[p.id,p.name,p.mobile].join(' ').toLowerCase().includes(search.toLowerCase())).slice(0,50);if(serial.current===ticket){setOptions(rows.map(p=>({value:p.id,label:p.id+' · '+p.name,name:p.name,mobile:p.mobile})));setError('')}}catch(e){if(serial.current===ticket)setError((e as Error).message)}finally{if(serial.current===ticket)setLoading(false)}},250);return()=>{clearTimeout(t);serial.current++}},[search,value]);
 return <Select showSearch allowClear aria-label="Search patient by name or ID" placeholder="Search patient ID or name" value={value||undefined} onSearch={setSearch} filterOption={false} loading={loading} options={options} notFoundContent={loading?<Spin size="small"/>:error||'No matching patients'} onChange={id=>onChange?.(id??'')} onSelect={(_,o)=>onSelect?.({id:o.value,name:o.name,mobile:o.mobile})}/>;
}
