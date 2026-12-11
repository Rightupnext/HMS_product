import {Router} from 'express';
import {prisma} from '../Database/prisma.js';
import {operationalMasterRecords,sharedKinds} from './masterSync.js';
const common=['departments','doctors','wards','rooms','beds'];
const allowed:Record<string,string[]>={doctor:[...common,'diagnoses','phrases','investigations','drugs','packages','packageMedicines'],nurse:[...common,'investigations'],laboratory:['departments','doctors','investigations'],pharmacy:['drugs','packages','packageMedicines'],pricing:['billing','packages'],billing:['billing','packages'],ot:[...common,'diagnoses','investigations'],'front-office':[...common,'referralTypes','referrals','billing','packages'],'central-store':['vendors','categories','locations','items'],'super-admin':sharedKinds};
export function masterCatalog(){const r=Router();r.get('/master-catalog',async(_req,res)=>{
 const kinds=allowed[res.locals.account.role]??[];
 const [saved,domain]=await Promise.all([prisma.adminRecord.findMany({where:{kind:{in:kinds}},select:{id:true,kind:true,data:true,updatedAt:true}}),operationalMasterRecords(prisma)]);
 const linked=domain.filter(r=>kinds.includes(r.kind)).map(r=>{const original=saved.find(s=>s.kind===r.kind&&(s.data as any).Code===(r.data as any).Code);return original?{...r,id:original.id,data:{...(original.data as object),...r.data}}:r});
 const rows=[...saved.filter(s=>!linked.some(r=>r.kind===s.kind&&(r.data as any).Code===(s.data as any).Code)),...linked];
 res.set('Cache-Control','no-store').json({records:rows});
 });return r;}

