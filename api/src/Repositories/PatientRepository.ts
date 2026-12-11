import type {Db,Prisma} from '../Database/prisma.js';
import {HttpError} from '../Utilities/HttpError.js';

export const patientInclude={
 addresses:true,
 opVisits:{orderBy:{visitDate:'desc'},include:{consultant:true,department:true,fees:true}},
 admissions:{where:{status:{in:['ADMITTED','CRITICAL']}},include:{bed:{include:{room:true}}}},
} satisfies Prisma.PatientInclude;
export type PatientWithRelations=Prisma.PatientGetPayload<{include:typeof patientInclude}>;

export const PatientRepository={
 list(db:Db,f:{search?:string;from?:Date;to?:Date},take:number){
  const words=f.search?.trim();
  return db.patient.findMany({
   where:{
    ...(words?{OR:[{patientNo:{contains:words}},{firstName:{contains:words}},{lastName:{contains:words}},{mobile:{contains:words}}]}:{}),
    ...(f.from||f.to?{createdAt:{...(f.from?{gte:f.from}:{}),...(f.to?{lt:f.to}:{})}}:{}),
   },
   include:patientInclude,orderBy:{createdAt:'desc'},take,
  });
 },
 findByNo:(db:Db,patientNo:string)=>db.patient.findFirst({where:{patientNo},include:patientInclude}),
 async requireByNo(db:Db,patientNo:string){
  const p=await db.patient.findFirst({where:{patientNo},select:{id:true,patientNo:true,firstName:true,lastName:true}});
  if(!p)throw HttpError.notFound(`Patient ${patientNo}`);
  return p;
 },
};
