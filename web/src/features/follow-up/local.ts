// Local (no-server) follow-up workspace: the doctor workspace's follow-up fixtures,
// marked "Scheduled" once an appointment has been booked against them. Front-office
// notes, outreach, reminder drafts and task assignments are stored in this browser.
import {followupDue} from '../treatment-followup/followupRecords';
import {initialVisits} from '../../shared/data/data';
import {directoryPatients} from '../patients/patientRecords';
import {overrideStore,todayIso} from '../../shared/lib/storage';
import {scheduledFollowUps} from '../appointments/local';
import type {FollowUpDetail,FollowUpFilters,FollowUpList,FollowUpNote,FollowUpPriority,FollowUpReminder,FollowUpRow,FollowUpStatus,FollowUpTask,FollowUpTaskInput,OutreachStatus} from './types';

type State={priority?:FollowUpPriority;outreach?:OutreachStatus;notes?:FollowUpNote[];reminders?:FollowUpReminder[];task?:FollowUpTask};
const state=overrideStore<State>('prems.v2.follow-up-state');

/** Advice recorded by the doctor at the originating visit (the fixtures carry none). */
const adviceByPatient:Record<string,string>={'PT-1024':'Review lab results','PT-1026':'Medication review','PT-1027':'Blood sugar review','PT-1028':'Repeat blood tests'};
/** Front-office staff who can be assigned follow-up tasks. */
export const followUpStaff=['Ramya Siva','Front Office Desk','Counselling Desk','Call Centre'];

export function dueStatus(due:string,today=todayIso()):FollowUpStatus{return due<today?'Overdue':due===today?'Due Today':'Upcoming'}

function allDetails():FollowUpDetail[]{
 const scheduled=scheduledFollowUps();const s=state.all();
 return followupDue.map(f=>{
  const id=`FU-${f.patientId}-${f.due}`;const p=directoryPatients.find(x=>x.id===f.patientId);const appt=scheduled.get(id);const o=s[id]??{};
  const visit=initialVisits.filter(v=>v.patientId===f.patientId&&v.date<=f.last).sort((a,b)=>b.date.localeCompare(a.date))[0];
  const status:FollowUpStatus=appt?'Scheduled':dueStatus(f.due);const reminders=o.reminders??[];
  const d:FollowUpDetail={id,patientId:f.patientId,patientName:p?.name??f.patientId,dueDate:f.due,mobile:p?.mobile??'',doctor:'Dr User',fromVisit:visit?.number??'—',advice:adviceByPatient[f.patientId]??'—',status,appointmentId:appt?.id,
   priority:o.priority??(status==='Overdue'?'High':'Medium'),outreachStatus:o.outreach??(appt?'Confirmed':'Pending'),reminderStatus:reminders[0]?.status??'Not Sent',taskStatus:o.task?.status??'Not Assigned' as const,
   notes:o.notes??[],reminders,task:o.task,nextAppointment:appt?.slot};
  return d;
 }).sort((a,b)=>a.dueDate.localeCompare(b.dueDate));
}
const toRow=({notes:_n,reminders:_r,task:_t,nextAppointment:_a,...row}:FollowUpDetail):FollowUpRow=>row;
const stamp=(by:string)=>({by,at:new Date().toISOString()});

export const localFollowUps={
 list(f:FollowUpFilters={}):FollowUpList{
  const all=allDetails().map(toRow);const q=(f.search??'').trim().toLowerCase();
  const items=all.filter(r=>(!q||[r.id,r.patientId,r.patientName,r.mobile,r.fromVisit].some(v=>v.toLowerCase().includes(q)))&&(!f.date||r.dueDate===f.date)&&(!f.status||r.status===f.status)&&(!f.doctor||r.doctor===f.doctor));
  return {items,stats:{listed:all.length,dueToday:all.filter(r=>r.status==='Due Today').length}};
 },
 get(id:string):FollowUpDetail{const d=allDetails().find(x=>x.id===id);if(!d)throw new Error('Follow-up not found.');return d},
 addNote(id:string,text:string,by:string){const d=this.get(id);state.patch(id,{notes:[{id:`FN-${Date.now()}`,text,...stamp(by)},...d.notes]});return this.get(id)},
 setOutreach(id:string,outreach:OutreachStatus){this.get(id);state.patch(id,{outreach});return this.get(id)},
 saveReminder(id:string,r:Pick<FollowUpReminder,'channel'|'message'|'status'>,by:string){
  const d=this.get(id);state.patch(id,{reminders:[{...r,...stamp(by)},...d.reminders],...(r.status==='Sent'&&d.outreachStatus==='Pending'?{outreach:'Contacted' as const}:{})});return this.get(id);
 },
 saveTask(id:string,t:FollowUpTaskInput,by:string){
  if(!followUpStaff.includes(t.assignedTo))throw new Error('Select a staff member to assign the task to.');
  this.get(id);state.patch(id,{task:{...t,...stamp(by)},priority:t.priority});return this.get(id);
 },
};
