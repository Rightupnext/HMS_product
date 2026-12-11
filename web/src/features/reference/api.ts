import {useEffect,useState} from 'react';
import {api} from '../../shared/api/http';
import {withFallback} from '../../shared/api/dataSource';

export type Doctor={id:string;name:string;department?:string};
export type Department={id:string;name:string};

// Raw reference data used when the server is not connected (mirrors server/prisma/seed).
export const localDoctors:Doctor[]=[{id:'DOC-001',name:'Dr User',department:'General medicine'},{id:'DOC-002',name:'Dr. Kumar',department:'General medicine'},{id:'DOC-003',name:'Dr. Priya',department:'Foot care'},{id:'DOC-004',name:'Dr. Anand',department:'Orthopaedics'}];
export const localDepartments:Department[]=[{id:'DEP-GM',name:'General medicine'},{id:'DEP-FC',name:'Foot care'},{id:'DEP-OR',name:'Orthopaedics'}];

export const referenceApi={
 doctors:()=>withFallback(()=>api.get<Doctor[]>('/reference/doctors'),()=>localDoctors),
 departments:()=>withFallback(()=>api.get<Department[]>('/reference/departments'),()=>localDepartments),
};

/** Doctor and department names for selects. Starts with local data so forms render immediately. */
export function useReference(){
 const [doctors,setDoctors]=useState(localDoctors.map(d=>d.name));
 const [departments,setDepartments]=useState(localDepartments.map(d=>d.name));
 useEffect(()=>{let live=true;referenceApi.doctors().then(d=>live&&setDoctors(d.map(x=>x.name)));referenceApi.departments().then(d=>live&&setDepartments(d.map(x=>x.name)));return()=>{live=false}},[]);
 return {doctors,departments};
}

export const toOptions=(xs:string[])=>xs.map(x=>({value:x,label:x}));
