import type {Db} from '../Database/prisma.js';
import {HttpError} from '../Utilities/HttpError.js';

export const ReferenceRepository={
 doctors:(db:Db)=>db.doctor.findMany({where:{isActive:true},include:{department:true},orderBy:{code:'asc'}}),
 departments:(db:Db)=>db.department.findMany({where:{isActive:true},orderBy:{name:'asc'}}),
 /** Resolve an optional doctor name from a form to its id. */
 async doctorId(db:Db,name?:string){
  if(!name)return undefined;
  const d=await db.doctor.findFirst({where:{name,isActive:true},select:{id:true}});
  if(!d)throw HttpError.badRequest(`Unknown doctor "${name}".`);
  return d.id;
 },
 async departmentId(db:Db,name?:string){
  if(!name)return undefined;
  const d=await db.department.findFirst({where:{name,isActive:true},select:{id:true}});
  if(!d)throw HttpError.badRequest(`Unknown department "${name}".`);
  return d.id;
 },
};
