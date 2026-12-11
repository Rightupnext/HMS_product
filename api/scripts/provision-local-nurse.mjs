import 'dotenv/config';
import {readFileSync,writeFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {PrismaClient} from '@prisma/client';
import {hashPassword} from '../dist/Auth/password.js';
const db=new PrismaClient(),root='D:/Codex-HMS-Runtime',path=root+'/local-secrets.json';
try{
 const s=JSON.parse(readFileSync(path,'utf8'));s.nurseEmail??='nurse@hms.local';s.nursePassword??=randomBytes(24).toString('base64url');
 let nurse=await db.account.findUnique({where:{email:s.nurseEmail}});
 if(!nurse)nurse=await db.account.create({data:{email:s.nurseEmail,name:'Nurse User',role:'nurse',passwordHash:await hashPassword(s.nursePassword)}});
 if(nurse.role!=='nurse')throw Error('Existing account is not a nurse. No role was changed.');
 // Local review setup only: assign three existing active admissions, never auto-assign new patients.
 const admissions=await db.ipAdmission.findMany({where:{status:{in:['ADMITTED','CRITICAL']}},include:{patient:true},orderBy:{admittedAt:'asc'},take:3});
 for(const a of admissions)await db.nurseAssignment.upsert({where:{nurseId_encounterNo:{nurseId:nurse.id,encounterNo:a.admissionNo}},create:{nurseId:nurse.id,patientNo:a.patient.patientNo,encounterNo:a.admissionNo},update:{}});
 writeFileSync(path,JSON.stringify(s,null,2));
 writeFileSync(root+'/NURSE-LOGIN.txt',`LOCAL DEVELOPMENT NURSE LOGIN\n\nhttp://127.0.0.1:5175/login/nurse\nEmail: ${s.nurseEmail}\nPassword: ${s.nursePassword}\n\nThree existing active admissions are assigned for local review. New admissions require explicit assignment.\nDo not publish this file.\n`);
 console.log('Local nurse account ready; '+admissions.length+' review admissions assigned. Credentials saved privately.');
}finally{await db.$disconnect()}
