import {useMemo} from 'react';
import {useResource} from '../../shared/hooks/useResource';
import {patientsApi} from './api';

/** Patient select options ("Name · ID · mobile"), optionally excluding some patient IDs. */
export function usePatientOptions(exclude?:Set<string>){
 const {data}=useResource(()=>patientsApi.list(),[]);
 return useMemo(()=>(data??[]).filter(p=>!exclude?.has(p.id)).map(p=>({value:p.id,label:`${p.name} · ${p.id}${p.mobile?` · ${p.mobile}`:''}`})),[data,exclude]);
}
