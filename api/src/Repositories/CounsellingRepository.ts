import type {Db,Prisma} from '../Database/prisma.js';

export const CounsellingRepository={
 list:(db:Db,where:Prisma.CounsellingSessionWhereInput,take:number)=>db.counsellingSession.findMany({where,include:{patient:true},orderBy:{sessionAt:'desc'},take}),
 create:(db:Db,data:Prisma.CounsellingSessionUncheckedCreateInput)=>db.counsellingSession.create({data,include:{patient:true}}),
};
