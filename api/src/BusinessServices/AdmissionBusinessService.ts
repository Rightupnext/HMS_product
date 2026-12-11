import {prisma,Prisma} from '../Database/prisma.js';
import {appSettings} from '../AppSettings/AppSettings.js';
import {AdmissionRepository,type AdmissionWithRelations} from '../Repositories/AdmissionRepository.js';
import {PatientRepository} from '../Repositories/PatientRepository.js';
import {ReferenceRepository} from '../Repositories/ReferenceRepository.js';
import {nextValue,pad,yearShort} from '../Utilities/NumberSequence.js';
import {fromWallClock,toWallClock} from '../Utilities/dates.js';
import {HttpError} from '../Utilities/HttpError.js';
import {ipStatusLabel,type BedDto,type BedOverviewDto,type IpAdmissionCreatedDto,type IpAdmissionListDto,type IpAdmissionRowDto,type IpStatusLabel} from '../Models/index.js';
import type {AdmissionInput} from '../Validators/index.js';
import type {Db} from '../Database/prisma.js';

const name=(p:{firstName:string;lastName:string|null})=>[p.firstName,p.lastName].filter(Boolean).join(' ');
type BedWithRoom={code:string;label:string;room:{code:string;ward:{code:string;name:string;type:string;tariff:unknown}}};
const toBed=(b:BedWithRoom):BedDto=>({id:b.code,ward:b.room.ward.name,wardCode:b.room.ward.code,room:b.room.code,bed:b.label,type:b.room.ward.type,tariff:Number(b.room.ward.tariff)});
const bedLabel=(b:BedWithRoom)=>`${b.room.code} · ${b.label}`;

function toRow(a:AdmissionWithRelations):IpAdmissionRowDto{
 return {id:a.admissionNo,visitId:a.visitNo??'—',patientId:a.patient.patientNo,patientName:name(a.patient),age:a.patient.ageYears,bed:a.bed.code,bedLabel:bedLabel(a.bed),doctor:a.doctor?.name??'—',admittedAt:fromWallClock(a.admittedAt),status:ipStatusLabel[a.status],source:'ip'};
}

async function requireActive(db:Db,admissionNo:string){
 const a=await AdmissionRepository.byNo(db,admissionNo);if(!a)throw HttpError.notFound(`Admission ${admissionNo}`);
 if(a.status!=='ADMITTED'&&a.status!=='CRITICAL')throw HttpError.conflict('This admission is no longer active.');
 return a;
}
async function requireVacantBed(db:Db,code:string){
 const bed=await AdmissionRepository.bedByCode(db,code);if(!bed||!bed.isActive||!bed.room.isActive||!bed.room.ward.isActive)throw HttpError.badRequest('Unknown bed.');
 await db.$queryRaw`SELECT id FROM beds WHERE id = ${bed.id} FOR UPDATE`;
 if(await AdmissionRepository.activeForBed(db,bed.id))throw HttpError.conflict('The selected bed is no longer vacant.');
 return bed;
}

async function settlement(db:Db,a:AdmissionWithRelations){const bills=await db.bill.findMany({where:{status:{not:'Cancelled'},OR:[{opIpNumber:a.admissionNo},{patientId:a.patient.patientNo,patientType:{in:['IP','Inpatient']},billDate:{gte:a.admittedAt}}]},include:{refunds:true}});const credits=await db.creditBill.findMany({where:{patientId:a.patient.patientNo,status:{notIn:['Cancelled','Rejected']},OR:[{opIpNumber:a.admissionNo},{opIpNumber:null}]}});const balances=new Map(bills.map(b=>[b.billNo,Math.max(0,Math.round((Number(b.net)-Number(b.paid))*100))]));const creditBalances=new Map<string,number>();for(const c of credits)creditBalances.set(c.billId,(creditBalances.get(c.billId)??0)+Math.max(0,Math.round((Number(c.approved)-Number(c.settled))*100)));for(const [key,amount] of creditBalances)balances.set(key,Math.max(balances.get(key)??0,amount));const outstanding=[...balances.values()].reduce((n,v)=>n+v,0);const pendingRefunds=bills.flatMap(b=>b.refunds).filter(r=>r.status==='Pending Approval'||r.status==='Approved').length;return{settled:bills.length>0&&outstanding===0&&pendingRefunds===0,billCount:bills.length,outstanding:outstanding/100,pendingRefunds,reason:!bills.length?'Billing clearance is not recorded. Create/review the admission bill before discharge.':outstanding>0?'Outstanding bills or credit balances must be settled.':pendingRefunds?'Approved or pending refunds must be completed.':'Accounts settled'};}

export const AdmissionBusinessService={
 async settlement(admissionNo:string){const a=await requireActive(prisma,admissionNo);return settlement(prisma,a)},
 async list(f:{search?:string;date?:string;ward?:string;doctor?:string;status?:IpStatusLabel}):Promise<IpAdmissionListDto>{
  const all=(await AdmissionRepository.all(prisma,appSettings.limits.maxListSize)).map(toRow);
  const q=f.search?.toLowerCase();
  const items=all.filter(r=>(!q||[r.id,r.visitId,r.patientId,r.patientName].some(v=>v.toLowerCase().includes(q)))&&(!f.date||r.admittedAt.startsWith(f.date))&&(!f.ward||r.bed.startsWith(f.ward+'-'))&&(!f.doctor||r.doctor===f.doctor)&&(!f.status||r.status===f.status));
  return {items,stats:{total:all.filter(r=>r.status!=='Cancelled').length,admitted:all.filter(r=>r.status==='Admitted'||r.status==='Critical').length,critical:all.filter(r=>r.status==='Critical').length}};
 },

 async bedOverview():Promise<BedOverviewDto>{
  const beds=await AdmissionRepository.beds(prisma);
  const items=beds.map(b=>{const a=b.admissions[0];return {...toBed(b),...(a?{occupant:{admissionId:a.admissionNo,patientId:a.patient.patientNo,patientName:name(a.patient)}}:{})}});
  const occupied=items.filter(b=>'occupant' in b).length;
  return {items,stats:{total:items.length,occupied,vacant:items.length-occupied}};
 },
 async vacantBeds():Promise<BedDto[]>{return (await AdmissionRepository.beds(prisma)).filter(b=>!b.admissions.length).map(toBed)},

 /** Admit a patient to a vacant bed. One active admission per patient and per bed (also enforced by partial unique indexes). */
 async admit(i:AdmissionInput):Promise<IpAdmissionCreatedDto>{
  const a=await prisma.$transaction(async tx=>{
   const patient=await PatientRepository.requireByNo(tx,i.patientId);
   await tx.$queryRaw`SELECT id FROM patients WHERE id = ${patient.id} FOR UPDATE`;
   if(await AdmissionRepository.activeForPatient(tx,patient.id))throw HttpError.conflict('Patient is already admitted.');
   const bed=await requireVacantBed(tx,i.bed);
   const yy=yearShort();const {numbering}=appSettings;
   return tx.ipAdmission.create({data:{
    admissionNo:`${numbering.admissionPrefix}${yy}${pad(await nextValue(tx,`ADMISSION:${yy}`,101),5)}`,visitNo:`${numbering.visitPrefix}${yy}${pad(await nextValue(tx,`VISIT:${yy}`),6)}`,
    patientId:patient.id,doctorId:await ReferenceRepository.doctorId(tx,i.doctor),bedId:bed.id,admittedAt:toWallClock(i.admittedAt),reason:i.reason,details:i.details,
   },include:{bed:{include:{room:{include:{ward:true}}}},patient:true}});
  });
  return {id:a.admissionNo,visitId:a.visitNo??'—',patientId:a.patient.patientNo,bed:a.bed.code,bedLabel:bedLabel(a.bed),ward:a.bed.room.ward.name};
 },

 async transfer(admissionNo:string,bedCode:string,actorId?:string){
  await prisma.$transaction(async tx=>{
   await tx.$queryRaw`SELECT id FROM ip_admissions WHERE admission_no = ${admissionNo} FOR UPDATE`;
   const a=await requireActive(tx,admissionNo);const bed=await requireVacantBed(tx,bedCode);
   await tx.ipAdmission.update({where:{id:a.id},data:{bedId:bed.id}});
   await tx.bedTransfer.create({data:{admissionId:a.id,fromBedId:a.bedId,toBedId:bed.id}});
   const requests=await tx.nursingEntry.findMany({where:{kind:'TransferRequest',status:'Submitted',encounterNo:admissionNo}});
   for(const r of requests)if((r.data as any).targetBed===bedCode){await tx.nursingEntry.update({where:{id:r.id},data:{status:'Resolved'}});if(actorId)await tx.clinicalAudit.create({data:{kind:'nursing-workflows',actorId,action:'TRANSFER_RESOLVED',revision:r.revision,payload:{requestId:r.id,admissionNo,fromBed:a.bed.code,toBed:bedCode}}})}
  },{isolationLevel:Prisma.TransactionIsolationLevel.ReadCommitted});
 },
 async discharge(admissionNo:string,_summary:string){await prisma.$transaction(async tx=>{await tx.$queryRaw`SELECT id FROM ip_admissions WHERE admission_no = ${admissionNo} FOR UPDATE`;const a=await requireActive(tx,admissionNo);await tx.$queryRaw`SELECT id FROM bills WHERE op_ip_number = ${admissionNo} FOR UPDATE`;const accounts=await settlement(tx,a);if(!accounts.settled)throw HttpError.conflict(accounts.reason);const stored=await tx.clinicalDataset.findUnique({where:{kind:'ward-records'}});const payload=stored?.payload as any;const signed=payload?.summaries?.find((s:any)=>s.admissionId===admissionNo&&s.patientId===a.patient.patientNo&&s.status==='Approved');if(!signed)throw HttpError.conflict('Doctor approval of the discharge summary is required before discharge.');const summary=['Admission: '+admissionNo,...['diagnosis','treatment','medication','followup','instructions'].map(k=>k+': '+signed[k])].join('\n');await tx.ipAdmission.update({where:{id:a.id},data:{status:'DISCHARGED',dischargeSummary:summary,dischargedAt:new Date()}})})},
 async cancel(admissionNo:string){const a=await requireActive(prisma,admissionNo);await prisma.ipAdmission.update({where:{id:a.id},data:{status:'CANCELLED',cancelledAt:new Date()}})},
 async intimate(admissionNo:string){const a=await requireActive(prisma,admissionNo);await prisma.ipAdmission.update({where:{id:a.id},data:{intimationAt:new Date()}})},
};

