import type {Db,Prisma} from '../Database/prisma.js';

export const admissionInclude={patient:true,doctor:true,bed:{include:{room:{include:{ward:true}}}}} satisfies Prisma.IpAdmissionInclude;
export type AdmissionWithRelations=Prisma.IpAdmissionGetPayload<{include:typeof admissionInclude}>;
export const ACTIVE:Prisma.EnumAdmissionStatusFilter={in:['ADMITTED','CRITICAL']};

export const AdmissionRepository={
 all:(db:Db,take:number)=>db.ipAdmission.findMany({include:admissionInclude,orderBy:[{admittedAt:'desc'},{admissionNo:'desc'}],take}),
 byNo:(db:Db,admissionNo:string)=>db.ipAdmission.findFirst({where:{admissionNo},include:admissionInclude}),
 activeForPatient:(db:Db,patientId:string)=>db.ipAdmission.findFirst({where:{patientId,status:ACTIVE}}),
 activeForBed:(db:Db,bedId:string)=>db.ipAdmission.findFirst({where:{bedId,status:ACTIVE}}),
 beds:(db:Db)=>db.bed.findMany({where:{isActive:true,room:{isActive:true,ward:{isActive:true}}},include:{room:{include:{ward:true}},admissions:{where:{status:ACTIVE},include:{patient:true}}},orderBy:{code:'asc'}}),
 bedByCode:(db:Db,code:string)=>db.bed.findFirst({where:{code},include:{room:{include:{ward:true}}}}),
};

