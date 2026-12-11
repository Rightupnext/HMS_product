import type { LabRequest, Prisma } from '@prisma/client';
import type { Db } from '../Database/prisma.js';
import { HttpError } from '../Utilities/HttpError.js';
import { hospitalToday,fromDbDate } from '../Utilities/dates.js';
import type { ResultInput } from './validation.js';

export type LabActor={id:string;name:string;role:string;laboratory?:{canVerify?:boolean;canApprove?:boolean}};
export const reportInclude={values:{orderBy:{position:'asc' as const}},previous:true,audits:{orderBy:[{revision:'asc' as const},{createdAt:'asc' as const}]}};
export type ReportRow=Prisma.LabReportGetPayload<{include:typeof reportInclude}>;
export const asJson=(value:unknown)=>JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
export const requestDTO=(row:LabRequest)=>({...row,documentDate:fromDbDate(row.documentDate),testDate:fromDbDate(row.testDate),requestedAt:row.requestedAt.toISOString(),collectedAt:row.collectedAt?.toISOString(),updatedAt:row.updatedAt.toISOString()});
export const reportDTO=(row:ReportRow)=>{const {audits:_,values:_values,previous:_previous,...fields}=row;return ({...fields,sample:false,date:fromDbDate(row.date),values:row.values.map(v=>({parameter:v.parameter,value:v.value,unit:v.unit,reference:v.reference})),previous:row.previous?{patientId:row.previous.patientId,investigation:row.previous.investigation,doctor:row.previous.doctor,date:fromDbDate(row.previous.date),sample:row.previous.sample,reason:row.previous.reason}:undefined,verifiedAt:row.verifiedAt?.toISOString(),releasedAt:row.releasedAt?.toISOString(),printedAt:row.printedAt?.toISOString(),createdAt:row.createdAt.toISOString(),updatedAt:row.updatedAt.toISOString(),audit:row.audits.map(a=>({id:a.id,action:a.action,actor:a.actor,at:a.createdAt.toISOString(),note:a.note,revision:a.revision}))});};
export function assertRevision(expected:number,actual:number){if(expected!==actual)throw HttpError.conflict('This laboratory record changed. Refresh the worklist before editing again.');}
export async function writeLabAudit(db:Db,actor:LabActor,requestId:string,reportId:string|null,revision:number,action:string,before:unknown,after:unknown,note=''){
  await db.labAudit.create({data:{requestId,reportId,revision,action,actorId:actor.id,actor:actor.name,note,snapshot:asJson({before:before??null,after})}});
}
export async function patientContext(db:Db,patientId:string,encounterId:string){
  const patient=await db.patient.findUnique({where:{patientNo:patientId}});if(!patient)throw HttpError.notFound('Registered patient');
  if(encounterId){const [visit,admission]=await Promise.all([db.opVisit.findUnique({where:{visitNo:encounterId}}),db.ipAdmission.findUnique({where:{admissionNo:encounterId}})]);const source=visit??admission;if(!source||source.patientId!==patient.id)throw HttpError.badRequest('The encounter does not belong to this patient.');}
  return patient;
}
export function validateResultContext(input:Pick<ResultInput,'date'|'previous'>,request:LabRequest,existing?:{date:string;hadPrevious:boolean}){
  if(input.date>hospitalToday())throw HttpError.badRequest('Report date cannot be in the future.');
  if(input.date<hospitalToday()&&!input.previous&&(existing?.date!==input.date||existing.hadPrevious))throw HttpError.badRequest('A backdated result requires the previous-date record and a reason.');
  if(input.previous){if(input.previous.patientId!==request.patientId||input.previous.investigation!==request.investigation)throw HttpError.badRequest('Previous record patient and investigation must match the request.');if(input.previous.date>input.date)throw HttpError.badRequest('Previous sample date cannot follow the report date.');}
}
export function requireReleased(report:ReportRow){if(report.status!=='Released')throw HttpError.conflict('Only released reports can be printed or downloaded as final reports.');}
