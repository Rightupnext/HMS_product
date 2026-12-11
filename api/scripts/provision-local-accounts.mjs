import 'dotenv/config';
import {readFileSync,writeFileSync} from 'node:fs';
import {PrismaClient} from '@prisma/client';
import {hashPassword} from '../dist/Auth/password.js';
const db=new PrismaClient();const s=JSON.parse(readFileSync('D:/Codex-HMS-Runtime/local-secrets.json','utf8'));
try{for(const role of ['doctor','front-office']){const email=role==='doctor'?s.doctorEmail:s.frontOfficeEmail;const password=role==='doctor'?s.doctorPassword:s.frontOfficePassword;if(!await db.account.findUnique({where:{email}}))await db.account.create({data:{email,name:role==='doctor'?'Dr User':'Front Office Staff',role,passwordHash:await hashPassword(password)}})}writeFileSync('D:/Codex-HMS-Runtime/LOCAL-LOGIN.txt',`LOCAL DEVELOPMENT HMS LOGIN\n\nDoctor: http://127.0.0.1:5175/login/doctor\nEmail: ${s.doctorEmail}\nPassword: ${s.doctorPassword}\n\nFront office: http://127.0.0.1:5175/login/front-office\nEmail: ${s.frontOfficeEmail}\nPassword: ${s.frontOfficePassword}\n\nUnique local development credentials. Do not publish or upload this file.\n`);console.log('Doctor and front-office accounts provisioned; local login file prepared.');}finally{await db.$disconnect()}
