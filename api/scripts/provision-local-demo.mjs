import 'dotenv/config';
import {writeFileSync} from 'node:fs';
import {PrismaClient} from '@prisma/client';
import {hashPassword} from '../dist/Auth/password.js';

if(process.env.NODE_ENV==='production'||!process.env.DATABASE_URL?.includes('127.0.0.1:3307')){
 throw Error('This command is restricted to the local development database.');
}
const password=process.env.HMS_DEMO_PASSWORD;
if(password!=='demo')throw Error('Set HMS_DEMO_PASSWORD to the requested local demo password.');
const db=new PrismaClient();
try{
 const accounts=await db.account.findMany({orderBy:{name:'asc'}});
 const primaryNames={'doctor':'Dr User','front-office':'Front Office Staff','nurse':'Nurse User','pharmacy':'Pharmacy User','billing':'Billing Staff','pricing':'Pricing Staff','laboratory':'Laboratory Staff','ot':'OT User','central-store':'Store Manager','super-admin':'Super Administrator','management':'Management User'};
 const roles=Object.keys(primaryNames);
 for(const role of ['billing','pricing','laboratory','ot','central-store','super-admin','management']){
  if(!accounts.some(a=>a.role===role&&a.active)){
   accounts.push(await db.account.create({data:{email:`${role}-demo@cdfc.local`,name:primaryNames[role],role,passwordHash:await hashPassword(password),settings:role==='laboratory'?{laboratory:{canVerify:true,canApprove:true}}:{}}}));
  }
 }
 for(const role of roles){if(!accounts.some(a=>a.role===role&&a.active))throw Error(`Missing active ${role} account.`)}
 const primary=new Map(roles.map(role=>[role,accounts.find(a=>a.role===role&&a.active&&a.name===primaryNames[role])??accounts.find(a=>a.role===role&&a.active)]));
 await db.$transaction(async tx=>{
  for(const account of accounts){
   const settings={...(account.settings??{})};
   if(roles.includes(account.role))settings.localDemoLogin=primary.get(account.role)?.id===account.id;
   await tx.account.update({where:{id:account.id},data:{passwordHash:await hashPassword(password),settings}});
  }
  await tx.accountSession.deleteMany({});
 });
 const login='LOCAL DEVELOPMENT DEMO LOGIN\n\nWorkspaces: doctor, front-office, nurse, pharmacy, billing, pricing, laboratory, ot.\nOpen http://127.0.0.1:5175/login/doctor and choose your role.\nFor each workspace: email demo@cdfc, password demo.\n\nLocal computer only. Do not publish these credentials or enable HMS_ENABLE_LOCAL_DEMO_LOGIN in production.\n';
 for(const file of ['LOCAL-DEMO-LOGIN.txt','LOCAL-LOGIN.txt','NURSE-LOGIN.txt','PHARMACY-LOGIN.txt'])writeFileSync(`D:/Codex-HMS-Runtime/${file}`,login);
 console.log(`Updated ${accounts.length} local account passwords; seven role-specific demo aliases enabled; active sessions cleared.`);
}finally{await db.$disconnect()}

