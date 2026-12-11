// Seeds reference data and the same demo records the frontend uses as its local
// fallback (src/patientRecords.ts, src/main.tsx demo queue, src/inpatientRecords.ts,
// src/followupRecords.ts), so the app looks the same with or without the server.
import {PrismaClient,type OpVisitStatus,type BillStatus} from '@prisma/client';

const prisma=new PrismaClient();
const wall=(s:string)=>new Date(`${s}:00Z`);
const day=(s:string)=>new Date(`${s}T00:00:00Z`);
const DEMO_DATE='2026-10-23';

const departments=[{code:'DEP-GM',name:'General medicine'},{code:'DEP-FC',name:'Foot care'},{code:'DEP-OR',name:'Orthopaedics'}];
const doctors=[{code:'DOC-001',name:'Dr User',dept:'DEP-GM'},{code:'DOC-002',name:'Dr. Kumar',dept:'DEP-GM'},{code:'DOC-003',name:'Dr. Priya',dept:'DEP-FC'},{code:'DOC-004',name:'Dr. Anand',dept:'DEP-OR'}];
const wards=[{code:'GW',name:'General Ward',beds:20,perRoom:2,roomPrefix:'G-',roomStart:101,type:'GENERAL',tariff:800},{code:'PW',name:'Private Ward',beds:10,perRoom:1,roomPrefix:'P-',roomStart:201,type:'PRIVATE',tariff:2500},{code:'ICU',name:'ICU',beds:6,perRoom:2,roomPrefix:'ICU-',roomStart:1,type:'ICU',tariff:5000}];
const patients=[
 {no:'PT-1024',first:'Rashiga',age:34,sex:'Female',mobile:'•••• 4621',registered:'2026-03-14'},
 {no:'PT-1035',first:'Arjun',last:'Kumar',age:44,sex:'Male',mobile:'•••• 5832',registered:'2026-05-02'},
 {no:'PT-1026',first:'Meera',last:'Shah',age:29,sex:'Female',mobile:'•••• 9148',registered:'2026-06-19'},
 {no:'PT-1027',first:'Ravi',last:'Menon',age:58,sex:'Male',mobile:'•••• 5728',registered:'2025-11-08'},
 {no:'PT-1028',first:'Sara',last:'Ali',age:41,sex:'Female',mobile:'•••• 2814',registered:'2026-08-23'},
 {no:'PT-1008',first:'John',last:'Thomas',age:62,sex:'Male',mobile:'',registered:'2025-07-30'},
 {no:'PT-DEMO-0310',first:'Lakshmi',last:'Rao',age:54,sex:'Female',mobile:'',registered:'2026-10-21'},
 {no:'PT-DEMO-0311',first:'Vikram',last:'Das',age:45,sex:'Male',mobile:'',registered:'2026-10-21'},
 {no:'PT-DEMO-0314',first:'Anita',last:'Shah',age:38,sex:'Female',mobile:'',registered:'2026-10-22'},
];
// Today's doctor queue on the demo date (status, time, visit type, bills).
const queue:{patient:string;time:string;type:string;status:OpVisitStatus;lab:number;service:number;other:number;bill:BillStatus;appt:'BOOKED'|'CHECKED_IN'}[]=[
 {patient:'PT-1024',time:'09:30',type:'Follow-up',status:'IN_CONSULTING',lab:0,service:0,other:0,bill:'PAID',appt:'CHECKED_IN'},
 {patient:'PT-1035',time:'09:45',type:'Consultation',status:'WAITING',lab:500,service:150,other:0,bill:'PARTIAL',appt:'CHECKED_IN'},
 {patient:'PT-1026',time:'10:00',type:'Consultation',status:'WAITING',lab:0,service:0,other:0,bill:'PENDING',appt:'CHECKED_IN'},
 {patient:'PT-1027',time:'10:15',type:'Follow-up',status:'WAITING',lab:150,service:0,other:0,bill:'PENDING',appt:'CHECKED_IN'},
 {patient:'PT-1028',time:'10:30',type:'Consultation',status:'WAITING',lab:0,service:200,other:50,bill:'PAID',appt:'BOOKED'},
];
const admissions=[{no:'IP-2026-0085',patient:'PT-1008',bed:'GW-12',date:'2026-10-20'},{no:'IP-310',patient:'PT-DEMO-0310',bed:'GW-15',date:'2026-10-21'},{no:'IP-311',patient:'PT-DEMO-0311',bed:'PW-03',date:'2026-10-21'},{no:'IP-314',patient:'PT-DEMO-0314',bed:'PW-06',date:'2026-10-22'}];
const followUps=[{patient:'PT-1024',due:'2026-10-22',advice:'Review lab results'},{patient:'PT-1027',due:'2026-10-22',advice:'Blood sugar review'},{patient:'PT-1028',due:'2026-10-29',advice:'Repeat blood tests'},{patient:'PT-1026',due:'2026-10-21',advice:'Medication review'}];

async function main(){
 if(await prisma.patient.count()){console.log('Database already has data; skipping seed. Use `pnpm db:reset` to start over.');return}
 await prisma.$transaction(async tx=>{
  const dept=new Map<string,string>();for(const d of departments)dept.set(d.code,(await tx.department.create({data:d})).id);
  const doc=new Map<string,string>();for(const d of doctors)doc.set(d.name,(await tx.doctor.create({data:{code:d.code,name:d.name,departmentId:dept.get(d.dept)}})).id);
  const bed=new Map<string,string>();
  for(const w of wards){
   const ward=await tx.ward.create({data:{code:w.code,name:w.name,type:w.type,tariff:w.tariff}});
   for(let i=0;i<w.beds;i++){
    const roomCode=`${w.roomPrefix}${w.roomStart+Math.floor(i/w.perRoom)}`;
    const room=(await tx.room.findFirst({where:{code:roomCode}}))??await tx.room.create({data:{code:roomCode,wardId:ward.id}});
    const code=`${w.code}-${String(i+1).padStart(2,'0')}`;
    bed.set(code,(await tx.bed.create({data:{code,label:`B${i%w.perRoom+1}`,roomId:room.id}})).id);
   }
  }
  const pat=new Map<string,string>();
  for(const p of patients)pat.set(p.no,(await tx.patient.create({data:{patientNo:p.no,firstName:p.first,lastName:p.last,ageYears:p.age,gender:p.sex,mobile:p.mobile,createdAt:new Date(`${p.registered}T09:00:00+05:30`),
   addresses:{create:[{type:'COMMUNICATION'},{type:'PERMANENT'}]}}})).id);
  for(const [i,q] of queue.entries()){
   await tx.opVisit.create({data:{visitNo:`OP202610${String(301+i).padStart(4,'0')}`,tokenNo:i+1,visitDate:day(DEMO_DATE),patientId:pat.get(q.patient)!,consultantId:doc.get('Dr User'),departmentId:dept.get('DEP-GM'),
    purpose:q.type,status:q.status,labBill:q.lab,serviceBill:q.service,otherAmount:q.other,billStatus:q.bill,createdAt:new Date(`${DEMO_DATE}T${q.time}:00+05:30`),
    fees:{create:[{item:'Consultation fee',amount:300,paymentMode:'Cash'}]}}});
   await tx.appointment.create({data:{appointmentNo:`APT26${String(1001+i).padStart(5,'0')}`,patientId:pat.get(q.patient)!,doctorId:doc.get('Dr User')!,slotAt:wall(`${DEMO_DATE}T${q.time}`),reason:q.type,status:q.appt}});
  }
  for(const a of admissions)await tx.ipAdmission.create({data:{admissionNo:a.no,patientId:pat.get(a.patient)!,doctorId:doc.get('Dr User'),bedId:bed.get(a.bed)!,admittedAt:wall(`${a.date}T09:00`)}});
  for(const f of followUps)await tx.followUp.create({data:{patientId:pat.get(f.patient)!,doctorId:doc.get('Dr User'),dueDate:day(f.due),advice:f.advice}});
  // Continue numbering after the seeded records.
  for(const [key,value] of Object.entries({'PATIENT:26':patients.length,'VISIT:26':53,'ADMISSION:26':100,'APPOINTMENT:26':2000,'COUNSELLING:26':1000,[`TOKEN:${DEMO_DATE}`]:queue.length}))
   await tx.numberSequence.create({data:{key,value}});
 },{timeout:60_000});
 console.log('Seeded departments, doctors, 36 beds, 9 patients, 5 OP visits, 5 appointments, 4 admissions and 4 follow-ups.');
}

main().catch(e=>{console.error(e);process.exit(1)}).finally(()=>prisma.$disconnect());
