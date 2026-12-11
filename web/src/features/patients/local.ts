import {initialClinicalVisits} from '../clinical/clinicalRecords';
import {syncFrontOpRows} from '../../shared/data/frontOfficeBridge';
// Local (no-server) patient repository: seed patients from patientRecords plus
// registrations saved in this browser.
import {directoryPatients} from './patientRecords';
import {initialVisits,loadLocal,type Visit} from '../../shared/data/data';
import {readJson,writeJson} from '../../shared/lib/storage';
import type {DirectoryPatient,PatientDetail,PatientListFilters,PatientRegistration,PatientVisit,RegistrationInput} from './types';
import {localOpVisitsFor,localOpStatus} from '../op-registration/local';

const KEY='prems.v2.patient-registrations';
const readAll=()=>{const v=readJson<PatientRegistration[]>(KEY,[]);return Array.isArray(v)?v:[]};
const yy=()=>String(new Date().getFullYear()).slice(-2);

export function toDirectoryPatient(r:PatientRegistration):DirectoryPatient{
 return {id:r.id,name:[r.firstName,r.lastName].filter(Boolean).join(' '),age:r.age,sex:r.gender,lastVisit:r.opVisit&&r.visitDate?r.visitDate:r.createdAt.slice(0,10),type:directoryPatients.find(p=>p.id===r.id)?.type??'Outpatient',admission:directoryPatients.find(p=>p.id===r.id)?.admission,mobile:r.mobile,bloodGroup:r.bloodGroup,registered:r.createdAt.slice(0,10)};
}

/** Keep the shared patient directory (used by the doctor workspace) aware of a patient. */
export function rememberPatient(p:DirectoryPatient){
 const existing=directoryPatients.find(x=>x.id===p.id);
 if(existing)Object.assign(existing,{...p,mobile:p.mobile||existing.mobile});else directoryPatients.unshift(p);
 if(existing&&p.type==='Outpatient'&&!p.admission)delete existing.admission;const value=existing??p;const cache=readJson<DirectoryPatient[]>('prems.v2.front-patient-cache',[]);writeJson('prems.v2.front-patient-cache',[value,...cache.filter(x=>x.id!==p.id)]);return value;
}
for(const r of (new URLSearchParams(location.search).get('review')==='1'?[]:readAll()))if(!directoryPatients.some(p=>p.id===r.id))directoryPatients.unshift(toDirectoryPatient(r));

export const localRegistrations=readAll;

function nextPatientId(){const used=new Set(directoryPatients.map(p=>p.id));let n=directoryPatients.length+1;const id=(k:number)=>`P${yy()}${String(k).padStart(6,'0')}`;while(used.has(id(n)))n++;return id(n)}
function nextVisitNumber(){const used=new Set([...initialClinicalVisits.map(v=>v.number),...loadLocal<Visit[]>('visits',initialVisits).map(v=>v.number),...readAll().map(r=>r.visitNumber)]);let n=54;while(used.has(`V${yy()}${String(n).padStart(6,'0')}`))n++;return `V${yy()}${String(n).padStart(6,'0')}`}

function registrationFor(p:DirectoryPatient):PatientRegistration{
 const stored=readAll().find(r=>r.id===p.id);if(stored)return stored;
 const [firstName,...rest]=p.name.split(' ');
 return {id:p.id,createdAt:(p.registered??p.lastVisit)+'T00:00:00',opVisit:false,firstName,lastName:rest.join(' ')||undefined,age:p.age,gender:p.sex,mobile:/^\d{10}$/.test(p.mobile)?p.mobile:'',bloodGroup:p.bloodGroup,communication:{},permanent:{},sameAddress:false};
}

export const localPatients={
 list(f:PatientListFilters={}){
  const q=(f.search??'').trim().toLowerCase();
  return directoryPatients.filter(p=>(!q||(p.name+' '+p.id+' '+p.mobile.replaceAll('•','')).toLowerCase().includes(q))&&(!f.from||(p.registered??p.lastVisit)>=f.from)&&(!f.to||(p.registered??p.lastVisit)<=f.to));
 },
 get(id:string):PatientDetail{const patient=directoryPatients.find(p=>p.id===id);if(!patient)throw new Error('Patient not found.');return {patient,registration:registrationFor(patient)}},
 create(input:RegistrationInput):DirectoryPatient{
  const r:PatientRegistration={...input,id:nextPatientId(),createdAt:new Date().toISOString(),visitNumber:input.opVisit?nextVisitNumber():undefined};
  writeJson(KEY,[...readAll(),r]);const p=toDirectoryPatient(r);rememberPatient(p);if(r.opVisit&&r.visitNumber&&r.visitDate)syncFrontOpRows([{id:r.visitNumber,patientId:p.id,patientName:p.name,age:p.age,mobile:p.mobile,token:'T-'+String(loadLocal<Visit[]>('visits',initialVisits).filter(v=>v.date===r.visitDate).length+1).padStart(3,'0'),date:r.visitDate,time:new Date().toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'}),doctor:r.consultant??'Dr User',department:r.department??'General medicine',purpose:r.purpose??'OP consultation',fee:r.fee??0,status:'Waiting',labBill:0,serviceBill:0,otherAmount:0,billStatus:'Pending',source:'registration'}]);window.dispatchEvent(new Event('prems:front-updated'));return p;
 },
 update(id:string,input:RegistrationInput):DirectoryPatient{
  const all=readAll();const base=this.get(id).registration;const next={...base,...input,id,createdAt:base.createdAt,visitNumber:base.visitNumber,opVisit:base.opVisit,visitDate:base.visitDate};
  const i=all.findIndex(x=>x.id===id);if(i>=0)all[i]=next;else all.push(next);writeJson(KEY,all);return rememberPatient(toDirectoryPatient(next));
 },
 visits(id:string):PatientVisit[]{
  const reg=this.get(id).registration;const status=localOpStatus();
  const visits=loadLocal<Visit[]>('visits',initialVisits);
  const rows:PatientVisit[]=visits.filter(v=>v.patientId===id).map(v=>({key:v.id,date:v.date,number:v.number,doctor:'Dr User',purpose:v.consultationType??'OP consultation',caseSheet:v.clinical||v.notes.complaints?'Available':'—',status:v.status,open:v.status!=='Completed'}));
  if(reg.opVisit&&reg.visitNumber&&reg.visitDate){const s=status[reg.visitNumber]?.status??'Waiting';rows.push({key:reg.visitNumber,date:reg.visitDate,number:reg.visitNumber,doctor:reg.consultant??'—',purpose:reg.purpose||'—',caseSheet:'—',status:s,open:s==='Waiting'})}
  for(const o of localOpVisitsFor(id)){const s=status[o.id]?.status??'Waiting';rows.push({key:o.id,date:o.date,number:o.id,doctor:o.consultant??'—',purpose:o.purpose||o.visitType||'—',caseSheet:'—',status:s,open:s==='Waiting'})}
  return rows.filter((r,i)=>rows.findIndex(x=>x.key===r.key)===i).sort((a,b)=>b.date.localeCompare(a.date));
 },
};
