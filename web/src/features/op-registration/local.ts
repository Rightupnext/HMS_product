import {bridgeVisits,syncFrontOpRows,localDoctorStatus,setFrontVisitStatus} from '../../shared/data/frontOfficeBridge';
// Local (no-server) OP visit repository. Rows come from three raw sources:
// today's doctor queue (demo context), OP visits created during patient registration,
// and OP registrations saved in this browser. Status changes are stored as overrides.
import {directoryPatients} from '../patients/patientRecords';
import {overrideStore,readJson,writeJson} from '../../shared/lib/storage';
import {clock} from '../../shared/lib/format';
import {getDemoQueue,updateDemoQueueStatus} from '../front-office/demoContext';
import {localRegistrations} from '../patients/local';
import type {OpStatus,OpVisitCreated,OpVisitFilters,OpVisitInput,OpVisitList,OpVisitRow} from './types';

type StoredOpVisit=OpVisitInput&{id:string;token:string;time:string;createdAt:string};
const VISITS='prems.v2.op-registrations';
const status=overrideStore<{status:OpStatus}>('prems.v2.op-status-v2');
// One-time migration from the earlier flat {id: status} format.
{const legacy=readJson<Record<string,OpStatus>|null>('prems.v2.op-status',null);if(legacy){for(const [id,v] of Object.entries(legacy))status.patch(id,{status:v});localStorage.removeItem('prems.v2.op-status')}}
const readVisits=()=>{const v=readJson<StoredOpVisit[]>(VISITS,[]);return Array.isArray(v)?v:[]};

export const localOpStatus=status.all;
export const localOpVisitsFor=(patientId:string)=>readVisits().filter(o=>o.patientId===patientId);

const queueStatus=(s:string):OpStatus=>s==='In progress'?'In Consulting':s==='Completed'?'Completed':'Waiting';
const sampleBills=[{lab:0,service:0,other:0,bill:'Paid'},{lab:500,service:150,other:0,bill:'Partial'},{lab:0,service:0,other:0,bill:'Pending'},{lab:150,service:0,other:0,bill:'Pending'},{lab:0,service:200,other:50,bill:'Paid'}] as const;

function allRows():OpVisitRow[]{
 const patient=(id:string)=>directoryPatients.find(p=>p.id===id);
 const rawIds=new Set([...localRegistrations().map(r=>r.visitNumber),...readVisits().map(r=>r.id)]);
 const rows:OpVisitRow[]=bridgeVisits().filter(v=>!rawIds.has(v.id)).map(v=>({id:v.id,patientId:v.patientId,patientName:patient(v.patientId)?.name??v.patientId,age:patient(v.patientId)?.age??null,mobile:patient(v.patientId)?.mobile??'',token:'T-'+String(v.token).padStart(3,'0'),date:v.date,time:v.time,doctor:'Dr User',department:'General medicine',purpose:v.consultationType??'OP consultation',fee:0,status:(v.cancelled?'Cancelled':queueStatus(v.status)),labBill:0,serviceBill:0,otherAmount:0,billStatus:'Pending',source:'queue'}));
 for(const r of localRegistrations())if(r.opVisit&&r.visitNumber&&r.visitDate){const p=patient(r.id);rows.push({id:r.visitNumber,patientId:r.id,patientName:p?.name??r.firstName,age:r.age,mobile:r.mobile,token:'—',date:r.visitDate,time:clock(r.createdAt),doctor:r.consultant??'—',department:r.department??'—',purpose:r.purpose||'—',fee:r.fee??0,status:'Waiting',labBill:0,serviceBill:0,otherAmount:0,billStatus:r.fee?'Paid':'Pending',source:'registration'})}
 for(const o of readVisits()){const p=patient(o.patientId);const fee=o.fees.reduce((t,f)=>t+f.amount,0);rows.push({id:o.id,patientId:o.patientId,patientName:p?.name??o.patientId,age:p?.age??null,mobile:p?.mobile??'',token:o.token,date:o.date,time:o.time,doctor:o.consultant??'—',department:o.department??'—',purpose:o.purpose||o.visitType||'—',fee,status:'Waiting',labBill:0,serviceBill:0,otherAmount:0,billStatus:fee?'Paid':'Pending',source:'op'})}
 const overrides=status.all();
 return rows.map(r=>({...r,status:localDoctorStatus(r.id)??overrides[r.id]?.status??r.status})).sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
}

export function filterOpVisits(rows:OpVisitRow[],f:OpVisitFilters){
 const q=(f.search??'').trim().toLowerCase();
 return rows.filter(r=>(!q||[r.id,r.patientId,r.patientName,r.mobile,r.token].some(v=>v.toLowerCase().includes(q)))&&(!f.date||r.date===f.date)&&(!f.department||r.department===f.department)&&(!f.doctor||r.doctor===f.doctor)&&(!f.status||r.status===f.status)&&(!f.excludeCancelled||r.status!=='Cancelled'));
}
export const opStats=(rows:OpVisitRow[])=>({total:rows.filter(r=>r.status!=='Cancelled').length,waiting:rows.filter(r=>r.status==='Waiting').length,inConsulting:rows.filter(r=>r.status==='In Consulting').length,completed:rows.filter(r=>r.status==='Completed').length});

export const localOpVisits={
 list:(f:OpVisitFilters={}):OpVisitList=>{const all=allRows();syncFrontOpRows(all);return {items:filterOpVisits(all,f),stats:opStats(all)}},
 create(input:OpVisitInput):OpVisitCreated{
  const all=readVisits();const now=new Date();const used=new Set(allRows().map(r=>r.id));
  let n=1+all.length;const id=(k:number)=>`OP${now.getFullYear()}${String(k).padStart(4,'0')}`;while(used.has(id(n)))n++;
  const sameDay=allRows().filter(r=>r.date===input.date&&r.token!=='—').length;
  const record:StoredOpVisit={...input,id:id(n),token:`T-${String(sameDay+1).padStart(3,'0')}`,time:now.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'}),createdAt:now.toISOString()};
  writeJson(VISITS,[...all,record]);syncFrontOpRows(allRows());
  return {id:record.id,token:record.token,date:record.date,patientId:record.patientId,patientName:directoryPatients.find(p=>p.id===record.patientId)?.name??record.patientId};
 },
 setStatus(id:string,next:OpStatus){
  const row=allRows().find(r=>r.id===id);if(!row)throw new Error('OP visit not found.');
  syncFrontOpRows([row]);setFrontVisitStatus(id,next);status.patch(id,{status:next});
 },
};
