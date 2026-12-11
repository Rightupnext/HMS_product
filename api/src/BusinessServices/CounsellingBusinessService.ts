import {prisma} from '../Database/prisma.js';
import {appSettings} from '../AppSettings/AppSettings.js';
import {CounsellingRepository} from '../Repositories/CounsellingRepository.js';
import {PatientRepository} from '../Repositories/PatientRepository.js';
import {nextValue,pad,yearShort} from '../Utilities/NumberSequence.js';
import {fromWallClock,toDbDate,toWallClock} from '../Utilities/dates.js';
import type {CounsellingRecordDto} from '../Models/index.js';
import type {CounsellingInput} from '../Validators/index.js';

type Row=Awaited<ReturnType<typeof CounsellingRepository.create>>;
const toDto=(s:Row):CounsellingRecordDto=>({id:s.sessionNo,patientId:s.patient.patientNo,patientName:[s.patient.firstName,s.patient.lastName].filter(Boolean).join(' '),session:s.sessionType,sessionAt:fromWallClock(s.sessionAt),notes:s.notes,counsellor:s.counsellor});

export const CounsellingBusinessService={
 async list(f:{search?:string;date?:string}){
  const q=f.search;const day=f.date?toDbDate(f.date):undefined;
  const rows=await CounsellingRepository.list(prisma,{
   ...(q?{OR:[{notes:{contains:q}},{counsellor:{contains:q}},{patient:{OR:[{patientNo:{contains:q}},{firstName:{contains:q}},{lastName:{contains:q}}]}}]}:{}),
   ...(day?{sessionAt:{gte:day,lt:new Date(day.getTime()+86_400_000)}}:{}),
  },appSettings.limits.maxListSize);
  return rows.map(toDto);
 },
 async create(i:CounsellingInput){
  const s=await prisma.$transaction(async tx=>{
   const patient=await PatientRepository.requireByNo(tx,i.patientId);const yy=yearShort();
   return CounsellingRepository.create(tx,{sessionNo:`${appSettings.numbering.counsellingPrefix}${yy}${pad(await nextValue(tx,`COUNSELLING:${yy}`,1001),5)}`,patientId:patient.id,sessionType:i.session,sessionAt:toWallClock(i.sessionAt),notes:i.notes,counsellor:i.counsellor});
  });
  return toDto(s);
 },
};
