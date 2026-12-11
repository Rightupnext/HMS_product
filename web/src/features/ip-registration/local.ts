import {calculateSettlement} from './settlement';
import {syncFrontAdmissions} from '../../shared/data/frontOfficeBridge';
// Local (no-server) IP admission and bed repository. Seed admissions come from the
// doctor's ward-round fixtures; front-office admissions and state changes are stored here.
import {assignedAdmissions,readWardStore} from '../inpatient/inpatientRecords';
import {directoryPatients} from '../patients/patientRecords';
import {overrideStore,readJson,writeJson} from '../../shared/lib/storage';
import type {Bed,BedOverview,IpAdmissionCreated,IpAdmissionInput,IpAdmissionList,IpAdmissionRow,IpFilters,IpStatus} from './types';

// Raw bed master (mirrors the Ward/Room/Bed seed on the server).
export const wards=[{code:'GW',name:'General Ward',beds:20,perRoom:2,roomPrefix:'G-',roomStart:101,type:'GENERAL',tariff:800},{code:'PW',name:'Private Ward',beds:10,perRoom:1,roomPrefix:'P-',roomStart:201,type:'PRIVATE',tariff:2500},{code:'ICU',name:'ICU',beds:6,perRoom:2,roomPrefix:'ICU-',roomStart:1,type:'ICU',tariff:5000}];
export const allBeds:Bed[]=wards.flatMap(w=>Array.from({length:w.beds},(_,i)=>({id:`${w.code}-${String(i+1).padStart(2,'0')}`,ward:w.name,wardCode:w.code,room:`${w.roomPrefix}${w.roomStart+Math.floor(i/w.perRoom)}`,bed:`B${i%w.perRoom+1}`,type:w.type,tariff:w.tariff})));
export const bedLabel=(id:string)=>{const b=allBeds.find(x=>x.id===id);return b?`${b.room} · ${b.bed}`:id};
const seedWard:Record<string,string>={'Ward A':'GW','Ward B':'PW'};

type StoredAdmission=IpAdmissionInput&{id:string;visitId:string;createdAt:string};
type AdmissionState={status?:IpStatus;bed?:string;dischargeSummary?:string;dischargedAt?:string;intimationAt?:string};
const ADMISSIONS='prems.v2.ip-admissions';
const state=overrideStore<AdmissionState>('prems.v2.ip-state');
const readAdmissions=()=>{const v=readJson<StoredAdmission[]>(ADMISSIONS,[]);return Array.isArray(v)?v:[]};
const yy=()=>String(new Date().getFullYear()).slice(-2);
const isActive=(r:{status:IpStatus})=>r.status==='Admitted'||r.status==='Critical';

function allRows():IpAdmissionRow[]{
 const s=state.all();const patient=(id:string)=>directoryPatients.find(p=>p.id===id);
 const seeded:IpAdmissionRow[]=assignedAdmissions.filter(a=>a.origin!=='front-office').map(a=>({id:a.id,visitId:'—',patientId:a.patientId,patientName:a.name,age:a.age,bed:a.frontBedCode??`${seedWard[a.ward]??'GW'}-${a.bed}`,bedLabel:'',doctor:'Dr User',admittedAt:a.admitted,status:'Admitted',source:'ward'}));
 const created:IpAdmissionRow[]=readAdmissions().map(a=>({id:a.id,visitId:a.visitId,patientId:a.patientId,patientName:patient(a.patientId)?.name??a.patientId,age:patient(a.patientId)?.age??null,bed:a.bed,bedLabel:'',doctor:a.doctor??'—',admittedAt:a.admittedAt,status:'Admitted',source:'ip'}));
 return [...seeded,...created].map(r=>{const o=s[r.id];const bed=o?.bed??r.bed;return {...r,status:o?.status??r.status,bed,bedLabel:bedLabel(bed)}}).sort((a,b)=>b.admittedAt.localeCompare(a.admittedAt)||b.id.localeCompare(a.id));
}

/** Keep the shared patient directory's inpatient flag in step with front-office admissions. */
function syncDirectory(){
 syncFrontAdmissions(allRows(),allBeds);
 const s=state.all();
 for(const r of allRows()){if(r.source==='ward'&&!s[r.id])continue;const p=directoryPatients.find(x=>x.id===r.patientId);if(!p)continue;
  if(isActive(r))Object.assign(p,{type:'Inpatient',admission:{id:r.id,date:r.admittedAt.slice(0,10),location:r.bedLabel}});
  else if(p.admission?.id===r.id){p.type='Outpatient';delete p.admission}}
}
if(new URLSearchParams(location.search).get('review')!=='1')syncDirectory();

const vacant=()=>{const taken=new Set(allRows().filter(isActive).map(r=>r.bed));return allBeds.filter(b=>!taken.has(b.id))};
function active(id:string){const r=allRows().find(x=>x.id===id);if(!r||!isActive(r))throw new Error('This admission is no longer active.');return r}
function patch(id:string,p:AdmissionState){state.patch(id,p);syncDirectory()}

function localSettlement(id:string){const a=active(id);const cache=readJson<any>('prems.v2.billing-clearance',{});return calculateSettlement(cache.bills??[],cache.credits??[],cache.refunds??[],id,a.patientId)}
export const localIp={
 settlement:localSettlement,
 list(f:IpFilters={}):IpAdmissionList{
  const all=allRows();const q=(f.search??'').trim().toLowerCase();
  const items=all.filter(r=>(!q||[r.id,r.visitId,r.patientId,r.patientName].some(v=>v.toLowerCase().includes(q)))&&(!f.date||r.admittedAt.slice(0,10)===f.date)&&(!f.ward||r.bed.startsWith(f.ward+'-'))&&(!f.doctor||r.doctor===f.doctor)&&(!f.status||r.status===f.status));
  return {items,stats:{total:all.filter(r=>r.status!=='Cancelled').length,admitted:all.filter(isActive).length,critical:all.filter(r=>r.status==='Critical').length}};
 },
 beds():BedOverview{
  const act=allRows().filter(isActive);
  const items=allBeds.map(b=>{const o=act.find(r=>r.bed===b.id);return o?{...b,occupant:{admissionId:o.id,patientId:o.patientId,patientName:o.patientName}}:b});
  const occupied=items.filter(b=>'occupant' in b&&b.occupant).length;
  return {items,stats:{total:items.length,occupied,vacant:items.length-occupied}};
 },
 vacantBeds:():Bed[]=>vacant(),
 admit(a:IpAdmissionInput):IpAdmissionCreated{
  if(allRows().some(r=>isActive(r)&&r.patientId===a.patientId))throw new Error('Patient is already admitted.');
  if(!vacant().some(b=>b.id===a.bed))throw new Error('The selected bed is no longer vacant.');
  const all=readAdmissions();
  const record:StoredAdmission={...a,id:`IP${yy()}${String(101+all.length).padStart(5,'0')}`,visitId:`V${yy()}${String(9001+all.length).padStart(6,'0')}`,createdAt:new Date().toISOString()};
  writeJson(ADMISSIONS,[...all,record]);syncDirectory();
  const bed=allBeds.find(b=>b.id===record.bed)!;
  return {id:record.id,visitId:record.visitId,patientId:record.patientId,bed:record.bed,bedLabel:bedLabel(record.bed),ward:bed.ward};
 },
 transfer(id:string,bed:string){active(id);if(!vacant().some(b=>b.id===bed))throw new Error('The selected bed is no longer vacant.');patch(id,{bed})},
 discharge(id:string,_summary:string){const a=active(id);const accounts=localSettlement(id);if(!accounts.settled)throw new Error(accounts.reason);const signed=readWardStore().summaries.find(s=>s.admissionId===id&&s.patientId===a.patientId&&s.status==='Approved');if(!signed)throw new Error('Doctor approval of the discharge summary is required before discharge.');const summary=['Admission: '+id,...['diagnosis','treatment','medication','followup','instructions'].map(k=>k+': '+signed[k as keyof typeof signed])].join('\n');patch(id,{status:'Discharged',dischargeSummary:summary,dischargedAt:new Date().toISOString()})},
 cancel(id:string){active(id);patch(id,{status:'Cancelled'})},
 intimate(id:string){active(id);patch(id,{intimationAt:new Date().toISOString()})},
};
