import {useEffect,useState} from 'react';
import {api} from './http';
import {serverMode} from './dataSource';
export type Master={id:string;kind:string;data:Record<string,any>};
const load=()=>api.get<{records:Master[]}>('/master-catalog').then(r=>r.records);
export function useMasterCatalog(kind:string){const[records,setRecords]=useState<Master[]>([]),[error,setError]=useState('');useEffect(()=>{if(!serverMode)return;let active=true;const refresh=()=>load().then(rows=>{if(active){setRecords(rows);setError('')}},e=>{if(active)setError((e as Error).message)});void load().then(rows=>{if(active)setRecords(rows)},e=>{if(active)setError((e as Error).message)});window.addEventListener('focus',refresh);window.addEventListener('hms:masters-updated',refresh);return()=>{active=false;window.removeEventListener('focus',refresh);window.removeEventListener('hms:masters-updated',refresh)}},[]);return {records:records.filter(r=>r.kind===kind&&r.data.Status!=='Inactive'),configured:records.some(r=>r.kind===kind),error}}

