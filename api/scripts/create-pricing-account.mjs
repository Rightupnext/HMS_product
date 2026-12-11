import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { hashPassword } from '../dist/Auth/password.js';

const db=new PrismaClient();
try {
  const input=z.object({email:z.string().email().max(160).transform(value=>value.trim().toLowerCase()),name:z.string().trim().min(1).max(120),password:z.string().min(12).max(256)}).parse({email:process.env.PRICING_ACCOUNT_EMAIL,name:process.env.PRICING_ACCOUNT_NAME??'Pricing Staff',password:process.env.PRICING_ACCOUNT_PASSWORD});
  const existing=await db.account.findUnique({where:{email:input.email}});
  if(existing){if(existing.role!=='pricing')throw new Error('That email belongs to another workspace. Use a separate pricing account.');console.log('Pricing account already exists. No password was changed.');}
  else{await db.account.create({data:{email:input.email,name:input.name,role:'pricing',passwordHash:await hashPassword(input.password)}});console.log('Pricing account created. Sign in using the configured email and password.');}
}catch(error){console.error(error.message);process.exitCode=1;}finally{await db.$disconnect();}
