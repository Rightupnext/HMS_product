import type {Prisma} from '@prisma/client';
import type {Db} from '../Database/prisma.js';

const listInclude={patient:true,doctor:true,appointments:{where:{status:{not:'CANCELLED'}},take:1},task:true,reminders:{orderBy:{createdAt:'desc'},take:1}} satisfies Prisma.FollowUpInclude;
const detailInclude={...listInclude,notes:{orderBy:{createdAt:'desc'}},reminders:{orderBy:{createdAt:'desc'}}} satisfies Prisma.FollowUpInclude;

export const FollowUpRepository={
 open:(db:Db,take:number)=>db.followUp.findMany({where:{status:{not:'CLOSED'}},include:listInclude,orderBy:{dueDate:'asc'},take}),
 detail:(db:Db,id:string)=>db.followUp.findUnique({where:{id},include:detailInclude}),
 addNote:(db:Db,followUpId:string,text:string,recordedBy:string)=>db.followUpNote.create({data:{followUpId,text,recordedBy}}),
 addReminder:(db:Db,data:Prisma.FollowUpReminderUncheckedCreateInput)=>db.followUpReminder.create({data}),
 update:(db:Db,id:string,data:Prisma.FollowUpUncheckedUpdateInput)=>db.followUp.update({where:{id},data}),
 upsertTask:(db:Db,followUpId:string,data:Omit<Prisma.FollowUpTaskUncheckedCreateInput,'followUpId'>)=>db.followUpTask.upsert({where:{followUpId},create:{...data,followUpId},update:data}),
};
