// Local development only: creates one demo account per workspace role and marks it as the
// local demo login. With HMS_ENABLE_LOCAL_DEMO_LOGIN=true and NODE_ENV=development, signing in
// as demo@gmail.com / demo@123 on any workspace login page opens that role's demo account.
import 'dotenv/config';
import {PrismaClient} from '@prisma/client';
import {hashPassword} from '../dist/Auth/password.js';

if(process.env.NODE_ENV==='production')throw Error('Refusing to provision demo accounts in production.');
const password='demo@123';
const names={'doctor':'Dr User','front-office':'Front Office Staff','nurse':'Nurse User','pharmacy':'Pharmacy User','billing':'Billing Staff','pricing':'Pricing Staff','laboratory':'Laboratory Staff','ot':'OT User','central-store':'Store Manager','super-admin':'Super Administrator','management':'Management User'};
const db=new PrismaClient();
try{
 const hash=await hashPassword(password);
 for(const [role,name] of Object.entries(names)){
  const email=`${role}-demo@gmail.local`;
  const settings={localDemoLogin:true,...(role==='laboratory'?{laboratory:{canVerify:true,canApprove:true}}:{})};
  // Only one demo alias per role.
  for(const other of await db.account.findMany({where:{role,NOT:{email}}})){
   const s={...(other.settings??{})};if(s.localDemoLogin){s.localDemoLogin=false;await db.account.update({where:{id:other.id},data:{settings:s}})}
  }
  await db.account.upsert({where:{email},create:{email,name,role,passwordHash:hash,settings},update:{passwordHash:hash,active:true,settings}});
 }
 console.log(`Demo login ready for ${Object.keys(names).length} workspaces: demo@gmail.com / ${password}`);
}finally{await db.$disconnect()}
