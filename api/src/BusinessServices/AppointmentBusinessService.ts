import {prisma} from '../Database/prisma.js';
import {appSettings} from '../AppSettings/AppSettings.js';
import {AppointmentRepository,type AppointmentWithRelations} from '../Repositories/AppointmentRepository.js';
import {PatientRepository} from '../Repositories/PatientRepository.js';
import {ReferenceRepository} from '../Repositories/ReferenceRepository.js';
import {nextValue,pad,yearShort} from '../Utilities/NumberSequence.js';
import {fromWallClock,hospitalNow,toWallClock} from '../Utilities/dates.js';
import {HttpError} from '../Utilities/HttpError.js';
import {apptStatusFromLabel,apptStatusLabel,type AppointmentListDto,type AppointmentRowDto,type ApptStatusLabel} from '../Models/index.js';
import type {AppointmentInput} from '../Validators/index.js';
import type {Db} from '../Database/prisma.js';

const name=(p:{firstName:string;lastName:string|null})=>[p.firstName,p.lastName].filter(Boolean).join(' ');
const toRow=(a:AppointmentWithRelations):AppointmentRowDto=>({id:a.appointmentNo,patientId:a.patient.patientNo,patientName:name(a.patient),age:a.patient.ageYears,mobile:a.patient.mobile,doctor:a.doctor.name,slot:fromWallClock(a.slotAt),reason:a.reason||'—',status:apptStatusLabel[a.status]});

async function requireDoctorId(db:Db,doctor:string){return (await ReferenceRepository.doctorId(db,doctor))!}
function assertFuture(slot:Date){if(slot<=hospitalNow())throw HttpError.badRequest('Choose a future slot.')}
export async function assertFree(db:Db,doctorId:string,doctor:string,slot:Date,exceptId?:string){await db.$queryRaw`SELECT id FROM doctors WHERE id = ${doctorId} FOR UPDATE`;if(await AppointmentRepository.clash(db,doctorId,slot,exceptId))throw HttpError.conflict(`${doctor} already has an appointment at this slot. Choose another time.`)}
async function requireAppointment(db:Db,no:string){const a=await AppointmentRepository.byNo(db,no);if(!a)throw HttpError.notFound(`Appointment ${no}`);return a}

export const AppointmentBusinessService={
 async list(f:{search?:string;doctor?:string;date?:string}):Promise<AppointmentListDto>{
  const raw=await AppointmentRepository.all(prisma,appSettings.limits.maxListSize);const now=hospitalNow();
  const all=raw.map(toRow);const q=f.search?.toLowerCase();
  const items=all.filter(r=>(!q||[r.id,r.patientId,r.patientName,r.mobile].some(v=>v.toLowerCase().includes(q)))&&(!f.doctor||r.doctor===f.doctor)&&(!f.date||r.slot.startsWith(f.date)));
  return {items,stats:{total:all.length,upcoming:raw.filter(a=>(a.status==='BOOKED'||a.status==='RESCHEDULED')&&a.slotAt>=now).length,checkedIn:raw.filter(a=>a.status==='CHECKED_IN').length,cancelled:raw.filter(a=>a.status==='CANCELLED').length}};
 },
 async get(no:string){return toRow(await requireAppointment(prisma,no))},

 /** Book a future slot. Booking against a follow-up marks that follow-up as scheduled. */
 async book(i:AppointmentInput){
  const slot=toWallClock(i.slot);assertFuture(slot);
  const a=await prisma.$transaction(async tx=>{
   const patient=await PatientRepository.requireByNo(tx,i.patientId);const doctorId=await requireDoctorId(tx,i.doctor);
   await assertFree(tx,doctorId,i.doctor,slot);
   if(i.followUpId){
    const f=await tx.followUp.findUnique({where:{id:i.followUpId}});
    if(!f||f.patientId!==patient.id)throw HttpError.badRequest('The follow-up does not belong to this patient.');
    if(f.status!=='PENDING')throw HttpError.conflict('This follow-up has already been scheduled.');
    await tx.followUp.update({where:{id:f.id},data:{status:'SCHEDULED'}});
   }
   const yy=yearShort();
   return tx.appointment.create({data:{appointmentNo:`${appSettings.numbering.appointmentPrefix}${yy}${pad(await nextValue(tx,`APPOINTMENT:${yy}`,2001),5)}`,patientId:patient.id,doctorId,slotAt:slot,reason:i.reason,followUpId:i.followUpId},include:{patient:true,doctor:true}});
  });
  return toRow(a);
 },

 async reschedule(no:string,p:{doctor:string;slot:string;reason?:string}){
  const slot=toWallClock(p.slot);assertFuture(slot);
  const a=await prisma.$transaction(async tx=>{
   const current=await requireAppointment(tx,no);
   if(current.status==='CHECKED_IN')throw HttpError.conflict('A checked-in appointment cannot be rescheduled.');
   if(current.status==='CANCELLED')throw HttpError.conflict('A cancelled appointment cannot be rescheduled. Book a new one.');
   const doctorId=await requireDoctorId(tx,p.doctor);await assertFree(tx,doctorId,p.doctor,slot,current.id);
   return tx.appointment.update({where:{id:current.id},data:{doctorId,slotAt:slot,reason:p.reason,status:'RESCHEDULED'},include:{patient:true,doctor:true}});
  });
  return toRow(a);
 },

 /** Check-in / cancel. Cancelling frees a linked follow-up so it can be scheduled again. */
 async setStatus(no:string,label:ApptStatusLabel){
  if(label==='Rescheduled')throw HttpError.badRequest('Use the reschedule action to change the slot.');
  await prisma.$transaction(async tx=>{
   await tx.$queryRaw`SELECT id FROM appointments WHERE appointment_no = ${no} FOR UPDATE`;
   const a=await requireAppointment(tx,no);
   if(a.status==='CANCELLED')throw HttpError.conflict('This appointment has been cancelled and can no longer change.');
   const next=apptStatusFromLabel[label];
   if(a.status==='CHECKED_IN'&&next!=='CHECKED_IN')throw HttpError.conflict('This appointment is already checked in. Manage its OP visit instead.');
   if(next==='CHECKED_IN'&&!a.checkedInVisitNo){const date=fromWallClock(a.slotAt).slice(0,10);const yy=date.slice(0,4);const visitNo=`${appSettings.numbering.opVisitPrefix}${yy}${pad(await nextValue(tx,`OPVISIT:${yy}`),4)}`;await tx.opVisit.create({data:{visitNo,patientId:a.patientId,consultantId:a.doctorId,departmentId:(await tx.doctor.findUnique({where:{id:a.doctorId}}))?.departmentId,visitDate:new Date(date+'T00:00:00Z'),tokenNo:await nextValue(tx,`TOKEN:${date}`),purpose:a.reason??'Appointment check-in',visitType:'Follow-up',status:'WAITING'}});await tx.appointment.update({where:{id:a.id},data:{checkedInVisitNo:visitNo}})}

   if(next==='CANCELLED'&&a.followUpId)await tx.followUp.update({where:{id:a.followUpId},data:{status:'PENDING'}});
   await tx.appointment.update({where:{id:a.id},data:{status:next,...(next==='CANCELLED'?{followUpId:null}:{})}});
  });
 },
};
