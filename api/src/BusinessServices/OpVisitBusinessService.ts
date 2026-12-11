import {prisma} from '../Database/prisma.js';
import {appSettings} from '../AppSettings/AppSettings.js';
import {OpVisitRepository,type OpVisitWithRelations} from '../Repositories/OpVisitRepository.js';
import {PatientRepository} from '../Repositories/PatientRepository.js';
import {ReferenceRepository} from '../Repositories/ReferenceRepository.js';
import {nextValue,pad} from '../Utilities/NumberSequence.js';
import {clockTime,fromDbDate,toDbDate} from '../Utilities/dates.js';
import {HttpError} from '../Utilities/HttpError.js';
import {billStatusLabel,opStatusFromLabel,opStatusLabel,type OpStatusLabel,type OpVisitCreatedDto,type OpVisitListDto,type OpVisitRowDto} from '../Models/index.js';
import type {OpVisitInput} from '../Validators/index.js';

const name=(p:{firstName:string;lastName:string|null})=>[p.firstName,p.lastName].filter(Boolean).join(' ');

function toRow(v:OpVisitWithRelations):OpVisitRowDto{
 return {id:v.visitNo,patientId:v.patient.patientNo,patientName:name(v.patient),age:v.patient.ageYears,mobile:v.patient.mobile,
  token:v.tokenNo?`${appSettings.numbering.tokenPrefix}${pad(v.tokenNo,3)}`:'—',date:fromDbDate(v.visitDate),time:clockTime(v.createdAt),
  doctor:v.consultant?.name??'—',department:v.department?.name??'—',purpose:v.purpose||v.visitType,fee:v.fees.reduce((t,f)=>t+Number(f.amount),0),
  status:opStatusLabel[v.status],labBill:Number(v.labBill),serviceBill:Number(v.serviceBill),otherAmount:Number(v.otherAmount),billStatus:billStatusLabel[v.billStatus],
  source:v.source==='REGISTRATION'?'registration':'op'};
}

export const OpVisitBusinessService={
 async list(f:{search?:string;date?:string;department?:string;doctor?:string;status?:OpStatusLabel;excludeCancelled?:'true'|'false'}):Promise<OpVisitListDto>{
  const all=(await OpVisitRepository.all(prisma,appSettings.limits.maxListSize)).map(toRow);
  const q=f.search?.toLowerCase();
  const items=all.filter(r=>(!q||[r.id,r.patientId,r.patientName,r.mobile,r.token].some(v=>v.toLowerCase().includes(q)))&&(!f.date||r.date===f.date)&&(!f.department||r.department===f.department)&&(!f.doctor||r.doctor===f.doctor)&&(!f.status||r.status===f.status)&&(f.excludeCancelled!=='true'||r.status!=='Cancelled'));
  return {items,stats:{total:all.filter(r=>r.status!=='Cancelled').length,waiting:all.filter(r=>r.status==='Waiting').length,inConsulting:all.filter(r=>r.status==='In Consulting').length,completed:all.filter(r=>r.status==='Completed').length}};
 },

 /** New OP Registration: allocates the visit number and the day's token in one transaction. */
 async create(i:OpVisitInput):Promise<OpVisitCreatedDto>{
  const v=await prisma.$transaction(async tx=>{
   const patient=await PatientRepository.requireByNo(tx,i.patientId);
   const [consultantId,departmentId]=await Promise.all([ReferenceRepository.doctorId(tx,i.consultant),ReferenceRepository.departmentId(tx,i.department)]);
   const fees=await Promise.all(i.fees.map(async f=>({item:f.item,amount:f.amount,paymentMode:f.mode,earnedDoctorId:await ReferenceRepository.doctorId(tx,f.earnedDoctor),earnedAmount:f.earnedAmount??0})));
   const year=i.date.slice(0,4);
   return OpVisitRepository.create(tx,{
    visitNo:`${appSettings.numbering.opVisitPrefix}${year}${pad(await nextValue(tx,`OPVISIT:${year}`),4)}`,tokenNo:await nextValue(tx,`TOKEN:${i.date}`),visitDate:toDbDate(i.date),
    patientId:patient.id,consultantId,departmentId,speciality:i.speciality,purpose:i.purpose,visitType:i.visitType??'Out Patient',grade:i.grade??'GENERAL',paymentMode:i.paymentMode,caseId:i.caseId,
    isPackage:!!i.packagePatient,packageName:i.packagePatient?i.packageName:undefined,notes:i.notes,referralType:i.referralType,referredBy:i.referredBy,referralDetail:i.referralDetail,
    billStatus:fees.some(f=>f.amount>0)?'PAID':'PENDING',fees:{create:fees},
   });
  });
  const row=toRow(v);
  return {id:row.id,token:row.token,date:row.date,patientId:row.patientId,patientName:row.patientName};
 },

 /** Queue moves and cancellation. Only waiting visits can be cancelled; cancelled visits are final. */
 async setStatus(visitNo:string,label:OpStatusLabel){
  const v=await OpVisitRepository.byVisitNo(prisma,visitNo);if(!v)throw HttpError.notFound(`OP visit ${visitNo}`);
  const next=opStatusFromLabel[label];
  if(v.status==='CANCELLED')throw HttpError.conflict('This visit has been cancelled and can no longer change.');
  if(next==='CANCELLED'&&v.status!=='WAITING')throw HttpError.conflict('Only waiting visits can be cancelled.');
  await prisma.opVisit.update({where:{id:v.id},data:{status:next}});
 },
};
