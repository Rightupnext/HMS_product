import {prisma} from '../Database/prisma.js';
import {appSettings} from '../AppSettings/AppSettings.js';
import {FollowUpRepository} from '../Repositories/FollowUpRepository.js';
import {HttpError} from '../Utilities/HttpError.js';
import {fromDbDate,fromWallClock,hospitalToday,toDbDate} from '../Utilities/dates.js';
import {channelFromLabel,channelLabel,outreachFromLabel,outreachLabel,priorityFromLabel,priorityLabel,reminderStatusFromLabel,reminderStatusLabel,taskStatusFromLabel,taskStatusLabel} from '../Models/index.js';
import type {FollowUpDetailDto,FollowUpListDto,FollowUpRowDto,FollowUpStatusLabel,OutreachStatusLabel} from '../Models/index.js';
import type {FollowUpReminderInput,FollowUpTaskInput} from '../Validators/index.js';

type ListRow=Awaited<ReturnType<typeof FollowUpRepository.open>>[number];
type DetailRow=NonNullable<Awaited<ReturnType<typeof FollowUpRepository.detail>>>;

/** Status from the due date, or "Scheduled" once an appointment is booked. Priority defaults to High when overdue. */
function toRow(x:ListRow,today:string):FollowUpRowDto{
 const due=fromDbDate(x.dueDate);const appt=x.status==='SCHEDULED'?x.appointments[0]:undefined;
 const status:FollowUpStatusLabel=appt?'Scheduled':due<today?'Overdue':due===today?'Due Today':'Upcoming';
 return {id:x.id,patientId:x.patient.patientNo,patientName:[x.patient.firstName,x.patient.lastName].filter(Boolean).join(' '),dueDate:due,mobile:x.patient.mobile,doctor:x.doctor?.name??'—',fromVisit:x.fromVisitNo??'—',advice:x.advice??'—',status,appointmentId:appt?.appointmentNo,
  priority:x.priority?priorityLabel[x.priority]:status==='Overdue'?'High':'Medium',
  outreachStatus:x.outreachStatus==='PENDING'&&appt?'Confirmed':outreachLabel[x.outreachStatus],
  reminderStatus:x.reminders[0]?reminderStatusLabel[x.reminders[0].status]:'Not Sent',
  taskStatus:x.task?taskStatusLabel[x.task.status]:'Not Assigned'};
}
function toDetail(x:DetailRow):FollowUpDetailDto{
 const appt=x.status==='SCHEDULED'?x.appointments[0]:undefined;
 return {...toRow(x,hospitalToday()),
  notes:x.notes.map(n=>({id:n.id,text:n.text,by:n.recordedBy,at:n.createdAt.toISOString()})),
  reminders:x.reminders.map(r=>({channel:channelLabel[r.channel],message:r.message,status:reminderStatusLabel[r.status],by:r.recordedBy,at:r.createdAt.toISOString()})),
  task:x.task?{assignedTo:x.task.assignedTo,dueDate:fromDbDate(x.task.dueDate),priority:priorityLabel[x.task.priority],status:taskStatusLabel[x.task.status],description:x.task.description??'',by:x.task.updatedBy,at:x.task.updatedAt.toISOString()}:undefined,
  nextAppointment:appt?fromWallClock(appt.slotAt):undefined};
}
async function requireOpen(id:string){
 const f=await prisma.followUp.findUnique({where:{id},select:{id:true,status:true,outreachStatus:true}});
 if(!f)throw HttpError.notFound('Follow-up');
 if(f.status==='CLOSED')throw HttpError.conflict('This follow-up is closed and can no longer be updated.');
 return f;
}
async function detail(id:string){const x=await FollowUpRepository.detail(prisma,id);if(!x)throw HttpError.notFound('Follow-up');return toDetail(x)}

export const FollowUpBusinessService={
 async list(f:{search?:string;date?:string;status?:FollowUpStatusLabel;doctor?:string}):Promise<FollowUpListDto>{
  const today=hospitalToday();
  const all=(await FollowUpRepository.open(prisma,appSettings.limits.maxListSize)).map(x=>toRow(x,today));
  const q=f.search?.toLowerCase();
  const items=all.filter(r=>(!q||[r.patientId,r.patientName,r.mobile,r.fromVisit].some(v=>v.toLowerCase().includes(q)))&&(!f.date||r.dueDate===f.date)&&(!f.status||r.status===f.status)&&(!f.doctor||r.doctor===f.doctor));
  return {items,stats:{listed:all.length,dueToday:all.filter(r=>r.status==='Due Today').length}};
 },
 get:detail,
 // Notes, reminders and tasks are recorded under the signed-in account's name, never a client-supplied one.
 async addNote(id:string,text:string,by:string){await requireOpen(id);await FollowUpRepository.addNote(prisma,id,text,by);return detail(id)},
 async setOutreach(id:string,status:OutreachStatusLabel){await requireOpen(id);await FollowUpRepository.update(prisma,id,{outreachStatus:outreachFromLabel[status]});return detail(id)},
 async saveReminder(id:string,r:FollowUpReminderInput,by:string){
  const f=await requireOpen(id);
  await prisma.$transaction(async tx=>{
   await FollowUpRepository.addReminder(tx,{followUpId:id,channel:channelFromLabel[r.channel],message:r.message,status:reminderStatusFromLabel[r.status],recordedBy:by});
   if(r.status==='Sent'&&f.outreachStatus==='PENDING')await FollowUpRepository.update(tx,id,{outreachStatus:'CONTACTED'});
  });
  return detail(id);
 },
 async saveTask(id:string,t:FollowUpTaskInput,by:string){
  await requireOpen(id);const priority=priorityFromLabel[t.priority];
  await prisma.$transaction(async tx=>{
   await FollowUpRepository.upsertTask(tx,id,{assignedTo:t.assignedTo,dueDate:toDbDate(t.dueDate),priority,status:taskStatusFromLabel[t.status],description:t.description??null,updatedBy:by});
   await FollowUpRepository.update(tx,id,{priority});
  });
  return detail(id);
 },
};
