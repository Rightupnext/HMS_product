import {clinicalRead,clinicalWrite} from '../doctor-backend/store';
import {serverMode} from '../../shared/api/dataSource';
import {initialVisits,Visit} from '../../shared/data/data';
import {initialClinicalVisits,readVisits} from '../clinical/clinicalRecords';
import {assignedAdmissions} from '../inpatient/inpatientRecords';
export type FollowupSource={id:string;patientId:string;kind:'Routine outpatient'|'Post-discharge';date:string};
export type FollowupAppointment={id:string;patientId:string;sourceId:string;category:FollowupSource['kind'];date:string;time:string;clinic:string;reason:string;status:'Scheduled';savedAt:string;by:string};
export type FollowupInstructions={appointmentId:string;patientId:string;sourceId:string;preparation:string;documents:string;status:'Draft'|'Saved';savedAt:string;by:string};
export type FollowupStore={appointments:FollowupAppointment[];drafts:FollowupInstructions[];instructions:FollowupInstructions[]};
export const followupKey='prems.v2.followups';
export const followupDue=[{patientId:'PT-1024',last:'2026-10-08',due:'2026-10-22'},{patientId:'PT-1027',last:'2026-10-15',due:'2026-10-22'},{patientId:'PT-1028',last:'2026-10-18',due:'2026-10-29'},{patientId:'PT-1026',last:'2026-10-07',due:'2026-10-21'}];
export const clinic='Dr User · General medicine';
export const candidateTimes=['09:00','09:30','10:00'];
export function readFollowups():FollowupStore{try{const s=JSON.parse(JSON.stringify(clinicalRead(followupKey,{appointments:[],drafts:[],instructions:[]}))||'null');if(s&&Array.isArray(s.appointments)&&Array.isArray(s.drafts)&&Array.isArray(s.instructions))return s}catch{}return{appointments:[],drafts:[],instructions:[]}}
export function writeFollowups(s:FollowupStore){clinicalWrite(followupKey,s);window.dispatchEvent(new Event('prems:followups-updated'))}
export function followupVisits():Visit[]{const map=new Map((serverMode?[]:[...initialVisits,...initialClinicalVisits]).map(v=>[v.id,v]));for(const v of readVisits())map.set(v.id,v);return [...map.values()]}
export function followupSources(patientId:string):FollowupSource[]{return [...followupVisits().filter(v=>v.patientId===patientId).map(v=>({id:v.id,patientId,kind:'Routine outpatient' as const,date:v.date})),...assignedAdmissions.filter(a=>a.patientId===patientId).map(a=>({id:a.id,patientId,kind:'Post-discharge' as const,date:a.admitted}))]}
export function localSlotAvailable(date:string,time:string,doctor:string,excludeId?:string){return candidateTimes.includes(time)&&!(date==='2026-11-05'&&time==='09:00')&&!readFollowups().appointments.some(a=>a.id!==excludeId&&a.date===date&&a.time===time&&a.clinic===doctor)}
