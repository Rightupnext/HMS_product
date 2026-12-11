import 'dotenv/config';
import {PrismaClient} from '@prisma/client';
const db=new PrismaClient();
try{
 const[email,encounterNo,action='assign']=process.argv.slice(2);
 if(!email||!encounterNo||!['assign','revoke'].includes(action))throw Error('Usage: node scripts/assign-nurse.mjs <nurse-email> <admission-or-OP-number> [assign|revoke]');
 const nurse=await db.account.findUnique({where:{email}});if(!nurse?.active||nurse.role!=='nurse')throw Error('Active nurse account not found.');
 const source=await db.ipAdmission.findUnique({where:{admissionNo:encounterNo},include:{patient:true}})??await db.opVisit.findUnique({where:{visitNo:encounterNo},include:{patient:true}});if(!source)throw Error('Encounter not found.');
 if(action==='assign'&&['DISCHARGED','COMPLETED','CANCELLED'].includes(source.status))throw Error('Cannot assign a closed encounter.');
 await db.nurseAssignment.upsert({where:{nurseId_encounterNo:{nurseId:nurse.id,encounterNo}},create:{nurseId:nurse.id,patientNo:source.patient.patientNo,encounterNo,active:action==='assign'},update:{active:action==='assign'}});
 console.log('Nurse assignment '+(action==='assign'?'saved.':'revoked.'));
}finally{await db.$disconnect()}
