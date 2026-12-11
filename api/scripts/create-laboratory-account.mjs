import 'dotenv/config';
import {PrismaClient} from '@prisma/client';
import {z} from 'zod';
import {hashPassword} from '../dist/Auth/password.js';
const db=new PrismaClient();
try{
 const input=z.object({email:z.string().trim().email().max(160).transform(value=>value.toLowerCase()),name:z.string().trim().min(1).max(120),password:z.string().min(12).max(256),canVerify:z.enum(['true','false']).transform(value=>value==='true'),canApprove:z.enum(['true','false']).transform(value=>value==='true')}).parse({email:process.env.LAB_ACCOUNT_EMAIL,name:process.env.LAB_ACCOUNT_NAME??'Laboratory Staff',password:process.env.LAB_ACCOUNT_PASSWORD,canVerify:process.env.LAB_ACCOUNT_CAN_VERIFY??'false',canApprove:process.env.LAB_ACCOUNT_CAN_APPROVE??'false'});
 if(await db.account.findUnique({where:{email:input.email}}))throw Error('Account already exists. No credentials or permissions were changed.');
 await db.account.create({data:{email:input.email,name:input.name,role:'laboratory',passwordHash:await hashPassword(input.password),settings:{laboratory:{canVerify:input.canVerify,canApprove:input.canApprove}}}});console.log('Laboratory account created with the requested entry, verification and approval permissions.');
}catch(error){console.error(error.message);process.exitCode=1;}finally{await db.$disconnect();}
