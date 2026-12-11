import type {Db,Prisma} from '../Database/prisma.js';

export const appointmentInclude={patient:true,doctor:true} satisfies Prisma.AppointmentInclude;
export type AppointmentWithRelations=Prisma.AppointmentGetPayload<{include:typeof appointmentInclude}>;

export const AppointmentRepository={
 all:(db:Db,take:number)=>db.appointment.findMany({include:appointmentInclude,orderBy:{slotAt:'desc'},take}),
 byNo:(db:Db,appointmentNo:string)=>db.appointment.findFirst({where:{appointmentNo},include:appointmentInclude}),
 /** Another live appointment for the same doctor and slot, if any. */
 clash:(db:Db,doctorId:string,slotAt:Date,exceptId?:string)=>db.appointment.findFirst({where:{doctorId,slotAt,status:{not:'CANCELLED'},...(exceptId?{id:{not:exceptId}}:{})}}),
};
