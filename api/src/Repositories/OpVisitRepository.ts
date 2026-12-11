import type {Db,Prisma} from '../Database/prisma.js';

export const opVisitInclude={patient:true,consultant:true,department:true,fees:true} satisfies Prisma.OpVisitInclude;
export type OpVisitWithRelations=Prisma.OpVisitGetPayload<{include:typeof opVisitInclude}>;

export const OpVisitRepository={
 all:(db:Db,take:number)=>db.opVisit.findMany({include:opVisitInclude,orderBy:[{visitDate:'desc'},{visitNo:'desc'}],take}),
 byVisitNo:(db:Db,visitNo:string)=>db.opVisit.findFirst({where:{visitNo},include:opVisitInclude}),
 create:(db:Db,data:Prisma.OpVisitUncheckedCreateInput)=>db.opVisit.create({data,include:opVisitInclude}),
};
