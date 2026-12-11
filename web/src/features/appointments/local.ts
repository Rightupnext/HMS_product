import {localOpVisits} from '../op-registration/local';
// Local (no-server) appointment repository. Seed appointments are today's doctor
// schedule; front-office bookings and status/reschedule changes are stored here.
import dayjs from 'dayjs';
import {directoryPatients} from '../patients/patientRecords';
import {overrideStore,readJson,writeJson} from '../../shared/lib/storage';
import {getDemoQueue} from '../front-office/demoContext';
import type {AppointmentFilters,AppointmentInput,AppointmentList,AppointmentRow,ApptStatus} from './types';

type Stored=AppointmentInput&{id:string;createdAt:string};
type State={status?:ApptStatus;slot?:string;doctor?:string;reason?:string};
const KEY='prems.v2.front-appointments';
const state=overrideStore<State>('prems.v2.front-appointment-state');
const readAll=()=>{const v=readJson<Stored[]>(KEY,[]);return Array.isArray(v)?v:[]};

const to24=(t:string)=>{const m=/(\d+):(\d+)\s*(AM|PM)/i.exec(t);if(!m)return '09:00';let h=Number(m[1])%12;if(m[3].toUpperCase()==='PM')h+=12;return `${String(h).padStart(2,'0')}:${m[2]}`};

function allRows():AppointmentRow[]{
 const s=state.all();const patient=(id:string)=>directoryPatients.find(p=>p.id===id);
 const seeded=getDemoQueue().map((q,i)=>({id:`APT${q.date.slice(2,4)}${String(1001+i).padStart(5,'0')}`,patientId:q.id,doctor:'Dr User',slot:`${q.date}T${to24(q.time)}`,reason:q.type,status:(q.status==='Scheduled'?'Booked':'Checked-in') as ApptStatus}));
 const created=readAll().map(a=>({id:a.id,patientId:a.patientId,doctor:a.doctor,slot:a.slot,reason:a.reason||'—',status:'Booked' as ApptStatus}));
 return [...seeded,...created].map(a=>{const o=s[a.id];const p=patient(a.patientId);return {...a,...o,patientName:p?.name??a.patientId,age:p?.age??null,mobile:p?.mobile??''}}).sort((a,b)=>b.slot.localeCompare(a.slot));
}
function assertSlotFree(doctor:string,slot:string,exceptId?:string){
 if(allRows().some(r=>r.id!==exceptId&&r.status!=='Cancelled'&&r.doctor===doctor&&r.slot===slot))throw new Error(`${doctor} already has an appointment at this slot. Choose another time.`);
}

export const localAppointments={
 list(f:AppointmentFilters={}):AppointmentList{
  const all=allRows();const q=(f.search??'').trim().toLowerCase();const now=dayjs().format('YYYY-MM-DDTHH:mm');
  const items=all.filter(r=>(!q||[r.id,r.patientId,r.patientName,r.mobile].some(v=>v.toLowerCase().includes(q)))&&(!f.doctor||r.doctor===f.doctor)&&(!f.date||r.slot.startsWith(f.date)));
  return {items,stats:{total:all.length,upcoming:all.filter(r=>(r.status==='Booked'||r.status==='Rescheduled')&&r.slot>=now).length,checkedIn:all.filter(r=>r.status==='Checked-in').length,cancelled:all.filter(r=>r.status==='Cancelled').length}};
 },
 get(id:string){const r=allRows().find(x=>x.id===id);if(!r)throw new Error('Appointment not found.');return r},
 book(a:AppointmentInput):AppointmentRow{
  assertSlotFree(a.doctor,a.slot);
  const all=readAll();const yy=String(new Date().getFullYear()).slice(-2);const used=new Set(allRows().map(r=>r.id));
  let n=2001+all.length;while(used.has(`APT${yy}${String(n).padStart(5,'0')}`))n++;
  const record:Stored={...a,id:`APT${yy}${String(n).padStart(5,'0')}`,createdAt:new Date().toISOString()};
  writeJson(KEY,[...all,record]);return this.get(record.id);
 },
 reschedule(id:string,patch:{doctor:string;slot:string;reason?:string}){this.get(id);assertSlotFree(patch.doctor,patch.slot,id);state.patch(id,{...patch,status:'Rescheduled'});return this.get(id)},
 setStatus(id:string,status:ApptStatus){const a=this.get(id);if(a.status==='Cancelled')throw Error('A cancelled appointment cannot be changed.');const links=readJson<Record<string,string>>('prems.v2.appointment-op-links',{});if(status==='Checked-in'&&!links[id]){const visit=localOpVisits.create({patientId:a.patientId,date:a.slot.slice(0,10),consultant:a.doctor,purpose:a.reason,visitType:'Follow-up',fees:[]});writeJson('prems.v2.appointment-op-links',{...links,[id]:visit.id})}state.patch(id,{status})},
};

/** Follow-up IDs that already have a live appointment booked against them. */
export function scheduledFollowUps():Map<string,AppointmentRow>{
 const rows=allRows();const out=new Map<string,AppointmentRow>();
 for(const a of readAll())if(a.followUpId){const r=rows.find(x=>x.id===a.id);if(r&&r.status!=='Cancelled')out.set(a.followUpId,r)}
 return out;
}
