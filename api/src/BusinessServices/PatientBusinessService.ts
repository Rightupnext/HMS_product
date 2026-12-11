import {prisma} from '../Database/prisma.js';
import {appSettings} from '../AppSettings/AppSettings.js';
import {PatientRepository,patientInclude,type PatientWithRelations} from '../Repositories/PatientRepository.js';
import {ReferenceRepository} from '../Repositories/ReferenceRepository.js';
import {nextValue,pad,yearShort} from '../Utilities/NumberSequence.js';
import {fromDbDate,fromWallClock,hospitalToday,toDbDate} from '../Utilities/dates.js';
import {HttpError} from '../Utilities/HttpError.js';
import {ipStatusLabel,opStatusLabel,type Address,type PatientDetailDto,type PatientRegistrationDto,type PatientSummaryDto,type PatientVisitDto} from '../Models/index.js';
import type {RegistrationInput} from '../Validators/index.js';

const fullName=(p:{firstName:string;lastName:string|null})=>[p.firstName,p.lastName].filter(Boolean).join(' ');
const n=(v:unknown)=>v===null||v===undefined?undefined:v;

export function toPatientSummary(p:PatientWithRelations):PatientSummaryDto{
 const active=p.admissions[0];
 return {id:p.patientNo,name:fullName(p),age:p.ageYears,sex:p.gender,lastVisit:p.opVisits[0]?fromDbDate(p.opVisits[0].visitDate):p.createdAt.toISOString().slice(0,10),type:active?'Inpatient':'Outpatient',mobile:p.mobile,bloodGroup:n(p.bloodGroup) as string|undefined,registered:p.createdAt.toISOString().slice(0,10),
  ...(active?{admission:{id:active.admissionNo,date:fromWallClock(active.admittedAt).slice(0,10),location:`${active.bed.room.code} · ${active.bed.label}`}}:{})};
}

function toRegistration(p:PatientWithRelations):PatientRegistrationDto{
 const addr=(type:'COMMUNICATION'|'PERMANENT'):Address=>{const a=p.addresses.find(x=>x.type===type);return a?{line:n(a.line) as string,area:n(a.area) as string,city:n(a.city) as string,pincode:n(a.pincode) as string,state:n(a.state) as string}:{}};
 const reg=p.opVisits.find(v=>v.source==='REGISTRATION');const fee=reg?.fees[0];
 return JSON.parse(JSON.stringify({
  id:p.patientNo,createdAt:p.createdAt.toISOString(),opVisit:!!reg,visitNumber:reg?.visitNo,consultant:reg?.consultant?.name,department:reg?.department?.name,visitDate:reg?fromDbDate(reg.visitDate):undefined,purpose:reg?.purpose,fee:fee?Number(fee.amount):undefined,payment:fee?.paymentMode,
  salutation:p.salutation,firstName:p.firstName,lastName:p.lastName,photo:p.photo,dob:p.dateOfBirth?fromDbDate(p.dateOfBirth):undefined,age:p.ageYears,gender:p.gender,mobile:p.mobile,altMobile:p.altMobile,email:p.email,
  maritalStatus:p.maritalStatus,fatherName:p.fatherName,spouseName:p.spouseName,motherName:p.motherName,bloodGroup:p.bloodGroup,registrationType:p.registrationType,
  communication:addr('COMMUNICATION'),permanent:addr('PERMANENT'),sameAddress:p.sameAddress,notes:p.notes,referralType:p.referralType,referralName:p.referralName,referralDetails:p.referralDetails,
  insurance:p.insurance,policyNumber:p.policyNumber,nationality:p.nationality,religion:p.religion,governmentId:p.governmentId,
 },(_k,v)=>v===null?undefined:v));
}

function patientFields(i:RegistrationInput){
 return {salutation:i.salutation,firstName:i.firstName,lastName:i.lastName,dateOfBirth:i.dob?toDbDate(i.dob):null,ageYears:i.age,gender:i.gender,mobile:i.mobile,altMobile:i.altMobile,email:i.email,
  maritalStatus:i.maritalStatus,fatherName:i.fatherName,spouseName:i.spouseName,motherName:i.motherName,bloodGroup:i.bloodGroup,registrationType:i.registrationType??'New',photo:i.photo,
  notes:i.notes,referralType:i.referralType,referralName:i.referralName,referralDetails:i.referralDetails,insurance:i.insurance,policyNumber:i.policyNumber,
  nationality:i.nationality,religion:i.religion,governmentId:i.governmentId,sameAddress:i.sameAddress};
}
const addresses=(i:RegistrationInput)=>[{type:'COMMUNICATION' as const,...i.communication},{type:'PERMANENT' as const,...(i.sameAddress?i.communication:i.permanent)}];

export const PatientBusinessService={
 async list(f:{search?:string;from?:string;to?:string}){
  const to=f.to?new Date(toDbDate(f.to).getTime()+86_400_000):undefined;
  const rows=await PatientRepository.list(prisma,{search:f.search,from:f.from?toDbDate(f.from):undefined,to},appSettings.limits.maxListSize);
  return rows.map(toPatientSummary);
 },

 async get(patientNo:string):Promise<PatientDetailDto>{
  const p=await PatientRepository.findByNo(prisma,patientNo);if(!p)throw HttpError.notFound(`Patient ${patientNo}`);
  return {patient:toPatientSummary(p),registration:toRegistration(p)};
 },

 /** Registers a patient and, when requested, opens an OP visit with the day's next token. */
 async create(input:RegistrationInput):Promise<PatientSummaryDto>{
  const {numbering}=appSettings;
  const patient=await prisma.$transaction(async tx=>{
   const yy=yearShort();
   const patientNo=`${numbering.patientPrefix}${yy}${pad(await nextValue(tx,`PATIENT:${yy}`),6)}`;
   const created=await tx.patient.create({data:{...patientFields(input),patientNo,addresses:{create:addresses(input)}}});
   if(input.opVisit){
    const date=input.visitDate??hospitalToday();
    const [consultantId,departmentId]=await Promise.all([ReferenceRepository.doctorId(tx,input.consultant),ReferenceRepository.departmentId(tx,input.department)]);
    await tx.opVisit.create({data:{
     visitNo:`${numbering.visitPrefix}${yy}${pad(await nextValue(tx,`VISIT:${yy}`),6)}`,tokenNo:await nextValue(tx,`TOKEN:${date}`),visitDate:toDbDate(date),
     patientId:created.id,consultantId,departmentId,purpose:input.purpose,paymentMode:input.payment,source:'REGISTRATION',billStatus:input.fee?'PAID':'PENDING',
     fees:input.fee?{create:[{item:'Consultation fee',amount:input.fee,paymentMode:input.payment??'Cash'}]}:undefined,
    }});
   }
   return tx.patient.findUniqueOrThrow({where:{id:created.id},include:patientInclude});
  });
  return toPatientSummary(patient);
 },

 async update(patientNo:string,input:RegistrationInput):Promise<PatientSummaryDto>{
  const {id}=await PatientRepository.requireByNo(prisma,patientNo);
  await prisma.$transaction(async tx=>{
   await tx.patient.update({where:{id},data:patientFields(input)});
   for(const a of addresses(input)){
    const existing=await tx.patientAddress.findFirst({where:{patientId:id,type:a.type},select:{id:true}});
    if(existing)await tx.patientAddress.update({where:{id:existing.id},data:a});else await tx.patientAddress.create({data:{...a,patientId:id}});
   }
  });
  return toPatientSummary((await PatientRepository.findByNo(prisma,patientNo))!);
 },

 /** OP visits and IP admissions for the patient, newest first. */
 async visits(patientNo:string):Promise<PatientVisitDto[]>{
  const {id}=await PatientRepository.requireByNo(prisma,patientNo);
  const [op,ip]=await Promise.all([
   prisma.opVisit.findMany({where:{patientId:id},include:{consultant:true}}),
   prisma.ipAdmission.findMany({where:{patientId:id},include:{doctor:true}}),
  ]);
  return [
   ...op.map(v=>({kind:'OP' as const,key:v.visitNo,date:fromDbDate(v.visitDate),number:v.visitNo,doctor:v.consultant?.name??'—',purpose:v.purpose||v.visitType,caseSheet:'—',status:opStatusLabel[v.status],open:v.status==='WAITING'})),
   ...ip.map(a=>({kind:'IP' as const,key:a.admissionNo,date:fromWallClock(a.admittedAt).slice(0,10),number:a.visitNo??a.admissionNo,doctor:a.doctor?.name??'—',purpose:a.reason||'IP admission',caseSheet:'—',status:ipStatusLabel[a.status],open:a.status==='ADMITTED'||a.status==='CRITICAL'})),
  ].sort((a,b)=>b.date.localeCompare(a.date));
 },
};
