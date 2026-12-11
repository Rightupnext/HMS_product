import { Prisma,type Db } from '../Database/prisma.js';
import { HttpError } from '../Utilities/HttpError.js';
import { nextValue,pad } from '../Utilities/NumberSequence.js';
import { toDbDate } from '../Utilities/dates.js';
import { createRequestSchema,type RequestInput } from './validation.js';
import { asJson,patientContext,requestDTO,writeLabAudit,type LabActor } from './records.js';

export async function insertRequest(db:Db,input:RequestInput,actor:LabActor,links:{clinicalRequestId?:string;careRequestId?:string}={}){
  const patient=await patientContext(db,input.patientId,input.encounterId);
  const id=`LAB-${pad(await nextValue(db,'laboratory-request'),8)}`;
  const row=await db.labRequest.create({data:{...input,...links,id,patientName:[patient.firstName,patient.lastName].filter(Boolean).join(' '),age:patient.ageYears,sex:patient.gender,mobile:patient.mobile,documentDate:toDbDate(input.documentDate),testDate:toDbDate(input.testDate),createdBy:actor.id}});
  await writeLabAudit(db,actor,row.id,null,row.revision,'Request registered',null,requestDTO(row));return row;
}
/** Explicit, idempotent import of registered doctor orders and forwarded nursing requests. */
export async function syncLaboratoryRequests(db:Db,actor:LabActor){
  await nextValue(db,'laboratory-import-lock');
  const dataset=await db.clinicalDataset.findUnique({where:{kind:'lab-requests'}});
  const forwarded=await db.careRequest.findMany();let imported=0,skipped=0;
  for(const raw of Array.isArray(dataset?.payload)?dataset.payload:[]){
    const source=raw as Record<string,any>;if(source.report){skipped++;continue;}
    if(!Array.isArray(source.tests)){skipped++;continue;}
    for(const test of source.tests){
      const existing=await db.labRequest.findFirst({where:{clinicalRequestId:String(source.id),testId:String(test.id)}});if(existing)continue;
      const parsed=createRequestSchema.safeParse({patientId:source.patientId,encounterId:source.encounterId,testId:test.id,investigation:test.name,sample:test.specimen,doctor:source.doctor,source:forwarded.some(row=>row.orderId===`LAB:${source.id}`)?'NURSE':'DOCTOR',documentDate:source.date,testDate:source.testDate??source.date,testTime:source.testTime??'00:00',indication:source.indication??'',notes:source.notes??'',priority:source.priority??'Routine'});
      if(!parsed.success){skipped++;continue;}
      try{await patientContext(db,parsed.data.patientId,parsed.data.encounterId);}catch(error){if(error instanceof HttpError){skipped++;continue;}throw error;}
      await insertRequest(db,parsed.data,actor,{clinicalRequestId:String(source.id)});imported++;
    }
  }
  for(const row of forwarded){
    if(row.orderId.startsWith('LAB:')||await db.labRequest.findUnique({where:{careRequestId:row.id}}))continue;
    const source=row.source as Record<string,any>;if(source?.kind!=='Investigation'||source.report)continue;
    const date=row.createdAt.toISOString().slice(0,10);
    const parsed=createRequestSchema.safeParse({patientId:row.patientNo,encounterId:row.encounterNo,testId:'',investigation:source.title,sample:source.sample||'Not recorded',doctor:source.orderedName||'Not recorded',source:'NURSE',documentDate:date,testDate:date,testTime:'00:00',indication:source.instructions??'',notes:row.notes,priority:'Routine'});
    if(!parsed.success){skipped++;continue;}try{await patientContext(db,row.patientNo,row.encounterNo);}catch(error){if(error instanceof HttpError){skipped++;continue;}throw error;}
    await insertRequest(db,parsed.data,actor,{careRequestId:row.id});imported++;
  }
  return {imported,skipped};
}
/** Publishes only fully released source tests; it never replaces an existing external report. */
export async function publishClinicalResults(db:Db,clinicalRequestId:string,actor:LabActor){
  await db.$queryRaw`SELECT kind FROM clinical_datasets WHERE kind = 'lab-requests' FOR UPDATE`;
  const dataset=await db.clinicalDataset.findUnique({where:{kind:'lab-requests'}});
  const records=(Array.isArray(dataset?.payload)?dataset.payload:[]) as Record<string,any>[];
  const source=records.find(row=>row.id===clinicalRequestId);if(!dataset||!source)throw HttpError.conflict('The originating doctor request is no longer available.');
  if(source.report)throw HttpError.conflict('A report already exists on the doctor request. It cannot be replaced.');
  const requests=await db.labRequest.findMany({where:{clinicalRequestId},include:{report:{include:{values:{orderBy:{position:'asc'}}}}}});
  const tests=source.tests as {id:string;name:string}[];
  const ordered=tests.map(test=>requests.find(request=>request.testId===test.id));
  if(ordered.some(request=>!request||request.report?.status!=='Released'))return false;
  const first=ordered[0]!;const report={id:first.report!.id,patientId:source.patientId,requestId:source.id,encounterId:source.encounterId,testId:tests.length===1?tests[0].id:'MULTI',date:first.report!.date.toISOString().slice(0,10),sample:false,values:ordered.flatMap(request=>request!.report!.values.map(value=>({test:tests.length===1?value.parameter:`${request!.investigation} / ${value.parameter}`,value:value.value,unit:value.unit,reference:value.reference,flag:''})))};
  const updated=records.map(row=>row.id===source.id?{...row,status:'Result ready',report}:row);
  await db.clinicalDataset.update({where:{kind:'lab-requests'},data:{revision:{increment:1},payload:asJson(updated)}});
  await db.clinicalAudit.create({data:{kind:'lab-requests',revision:dataset.revision+1,actorId:actor.id,action:'LAB_REPORT_RELEASED',payload:asJson({requestId:source.id,patientId:source.patientId,reportId:report.id})}});return true;
}
