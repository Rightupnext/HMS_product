import express,{ Router } from 'express';
import { prisma,Prisma } from '../Database/prisma.js';
import { HttpError } from '../Utilities/HttpError.js';
import { nextValue,pad } from '../Utilities/NumberSequence.js';
import { hospitalToday,toDbDate } from '../Utilities/dates.js';
import { attachmentSchema,calendarDate,collectSchema,conversationSchema,createRequestSchema,updateRequestSchema,createResultSchema,updateResultSchema,emptyBody,labId,listSchema,messageSchema,transitionSchema,LAB_REVIEW_CHECKS } from './validation.js';
import { asJson,assertRevision,patientContext,reportDTO,reportInclude,requestDTO,requireReleased,validateResultContext,writeLabAudit,type LabActor } from './records.js';
import { insertRequest,publishClinicalResults,syncLaboratoryRequests } from './integration.js';
import { laboratoryPDF } from './pdf.js';

const previousData=(previous:{patientId:string;investigation:string;doctor:string;date:string;sample:string;reason:string})=>({...previous,date:toDbDate(previous.date)});
const resultValues=(values:{parameter:string;value:string;unit:string;reference:string}[])=>values.map((value,position)=>({...value,position}));
async function loadedReport(id:string){const report=await prisma.labReport.findUnique({where:{id},include:reportInclude});if(!report)throw HttpError.notFound('Laboratory report');return report;}
const actorOf=(res:{locals:Record<string,any>})=>res.locals.account as LabActor;
function can(actor:LabActor,permission:'canVerify'|'canApprove'){return actor.laboratory?.[permission]===true;}
export function laboratoryRoutes(){
  const r=Router();
  r.use((_req,res,next)=>{if(res.locals.account?.role!=='laboratory')throw new HttpError(403,'Laboratory access is required.');res.set('Cache-Control','no-store');next();});
  r.get('/catalog',async(_req,res)=>{
    const state=await prisma.$transaction(async tx=>({version:1,requests:(await tx.labRequest.findMany({orderBy:{requestedAt:'desc'}})).map(requestDTO),reports:(await tx.labReport.findMany({include:reportInclude,orderBy:{createdAt:'desc'}})).map(reportDTO)}));
    res.json({...state,capabilities:{verify:can(actorOf(res),'canVerify'),approve:can(actorOf(res),'canApprove')}});
  });
  r.post('/requests/sync',async(req,res)=>{emptyBody.parse(req.body??{});res.json(await prisma.$transaction(tx=>syncLaboratoryRequests(tx,actorOf(res)),{timeout:30000}));});
  r.get('/requests',async(req,res)=>{const query=listSchema.parse(req.query);res.json((await prisma.labRequest.findMany({where:{status:query.status,priority:query.priority,patientId:query.patientId,...(query.from||query.to?{documentDate:{...(query.from?{gte:toDbDate(query.from)}:{}),...(query.to?{lte:toDbDate(query.to)}:{})}}:{}),...(query.search?{OR:[{id:{contains:query.search}},{patientName:{contains:query.search}},{patientId:{contains:query.search}},{investigation:{contains:query.search}}]}:{})},orderBy:{requestedAt:'desc'}})).map(requestDTO));});
  r.get('/requests/:id',async(req,res)=>{const request=await prisma.labRequest.findUnique({where:{id:labId.parse(req.params.id)}});if(!request)throw HttpError.notFound('Laboratory request');res.json(requestDTO(request));});
  r.post('/requests',async(req,res)=>{const input=createRequestSchema.parse(req.body);if(input.documentDate>hospitalToday())throw HttpError.badRequest('Request document date cannot be in the future.');res.status(201).json(requestDTO(await prisma.$transaction(tx=>insertRequest(tx,input,actorOf(res)))));});
  r.put('/requests/:id',async(req,res)=>{
    const id=labId.parse(req.params.id),{revision,...input}=updateRequestSchema.parse(req.body),actor=actorOf(res);
    if(input.documentDate>hospitalToday())throw HttpError.badRequest('Request document date cannot be in the future.');
    const saved=await prisma.$transaction(async tx=>{const before=await tx.labRequest.findUnique({where:{id}});if(!before)throw HttpError.notFound('Laboratory request');if(before.status!=='Requested'||before.clinicalRequestId||before.careRequestId)throw HttpError.conflict('Collected or imported requests cannot be edited here.');if(before.patientId!==input.patientId||before.encounterId!==input.encounterId)throw HttpError.badRequest('Patient and encounter context cannot be changed.');await patientContext(tx,input.patientId,input.encounterId);assertRevision(revision,before.revision);
      const changed=await tx.labRequest.updateMany({where:{id,revision,status:'Requested'},data:{...input,documentDate:toDbDate(input.documentDate),testDate:toDbDate(input.testDate),revision:{increment:1}}});assertRevision(1,changed.count);const after=await tx.labRequest.findUniqueOrThrow({where:{id}});await writeLabAudit(tx,actor,id,null,after.revision,'Request updated',requestDTO(before),requestDTO(after));return after;});res.json(requestDTO(saved));
  });
  r.post('/requests/:id/collect',async(req,res)=>{
    const id=labId.parse(req.params.id),{revision}=collectSchema.parse(req.body),actor=actorOf(res);
    const saved=await prisma.$transaction(async tx=>{const before=await tx.labRequest.findUnique({where:{id}});if(!before)throw HttpError.notFound('Laboratory request');assertRevision(revision,before.revision);if(before.status!=='Requested')throw HttpError.conflict('Sample collection has already been recorded.');const changed=await tx.labRequest.updateMany({where:{id,revision,status:'Requested'},data:{status:'Collected',collectedAt:new Date(),collectedBy:actor.id,revision:{increment:1}}});assertRevision(1,changed.count);const after=await tx.labRequest.findUniqueOrThrow({where:{id}});await writeLabAudit(tx,actor,id,null,after.revision,'Sample collected',requestDTO(before),requestDTO(after));return after;});res.json(requestDTO(saved));
  });
  r.post('/requests/:id/results',async(req,res)=>{
    const requestId=labId.parse(req.params.id),input=createResultSchema.parse(req.body),actor=actorOf(res);
    const saved=await prisma.$transaction(async tx=>{
      const request=await tx.labRequest.findUnique({where:{id:requestId}});if(!request)throw HttpError.notFound('Laboratory request');assertRevision(input.requestRevision,request.revision);if(request.status!=='Collected')throw HttpError.conflict('Collect the sample before entering results.');validateResultContext(input,request);
      const changed=await tx.labRequest.updateMany({where:{id:requestId,revision:input.requestRevision,status:'Collected'},data:{status:'Result entered',revision:{increment:1}}});assertRevision(1,changed.count);
      const id=`RPT-${pad(await nextValue(tx,'laboratory-report'),8)}`;
      await tx.labReport.create({data:{id,requestId,date:toDbDate(input.date),remark:input.remark,notes:input.notes,resultChecked:input.resultChecked,reviewChecks:[],reviewRemarks:'',approvalRemarks:'',createdBy:actor.id,values:{create:resultValues(input.values)},...(input.previous?{previous:{create:previousData(input.previous)}}:{})}});
      const report=await tx.labReport.findUniqueOrThrow({where:{id},include:reportInclude});await writeLabAudit(tx,actor,requestId,id,1,'Result entered',null,reportDTO(report));return {request:requestDTO(await tx.labRequest.findUniqueOrThrow({where:{id:requestId}})),report:reportDTO(await tx.labReport.findUniqueOrThrow({where:{id},include:reportInclude}))};
    });res.status(201).json(saved);
  });
  r.get('/reports',async(req,res)=>{const query=listSchema.parse(req.query);res.json((await prisma.labReport.findMany({where:{status:query.status,...(query.patientId?{request:{patientId:query.patientId}}:{}),...(query.from||query.to?{date:{...(query.from?{gte:toDbDate(query.from)}:{}),...(query.to?{lte:toDbDate(query.to)}:{})}}:{})},include:reportInclude,orderBy:{createdAt:'desc'}})).map(reportDTO));});
  r.get('/reports/:id',async(req,res)=>res.json(reportDTO(await loadedReport(labId.parse(req.params.id)))));
  r.put('/reports/:id/results',async(req,res)=>{
    const id=labId.parse(req.params.id),input=updateResultSchema.parse(req.body),actor=actorOf(res);
    const saved=await prisma.$transaction(async tx=>{
      const before=await tx.labReport.findUnique({where:{id},include:reportInclude});if(!before)throw HttpError.notFound('Laboratory report');assertRevision(input.revision,before.revision);if(!['Draft','Correction required'].includes(before.status))throw HttpError.conflict('Only draft reports or requested corrections can be edited.');const request=await tx.labRequest.findUniqueOrThrow({where:{id:before.requestId}});validateResultContext(input,request,{date:before.date.toISOString().slice(0,10),hadPrevious:!!before.previous});
      const changed=await tx.labReport.updateMany({where:{id,revision:input.revision,status:before.status},data:{date:toDbDate(input.date),remark:input.remark,notes:input.notes,resultChecked:input.resultChecked,status:'Draft',revision:{increment:1},version:{increment:before.status==='Correction required'?1:0},reviewChecks:[],reviewRemarks:'',approvalRemarks:'',verifiedBy:null,verifiedById:null,verifiedAt:null,approvedBy:null,approvedById:null,releasedAt:null}});assertRevision(1,changed.count);
      await tx.labResultValue.deleteMany({where:{reportId:id}});await tx.labResultValue.createMany({data:resultValues(input.values).map(value=>({...value,reportId:id}))});
      if(input.previous)await tx.labPreviousRecord.upsert({where:{reportId:id},create:{reportId:id,...previousData(input.previous)},update:previousData(input.previous)});else await tx.labPreviousRecord.deleteMany({where:{reportId:id}});
      const after=await tx.labReport.findUniqueOrThrow({where:{id},include:reportInclude});await writeLabAudit(tx,actor,before.requestId,id,after.revision,'Result corrected / updated',reportDTO(before),reportDTO(after));await tx.labRequest.update({where:{id:before.requestId},data:{status:'Result entered',revision:{increment:1}}});return {request:requestDTO(await tx.labRequest.findUniqueOrThrow({where:{id:before.requestId}})),report:reportDTO(await tx.labReport.findUniqueOrThrow({where:{id},include:reportInclude}))};
    });res.json(saved);
  });
  r.post('/reports/:id/transition',async(req,res)=>{
    const id=labId.parse(req.params.id),input=transitionSchema.parse(req.body),actor=actorOf(res);
    const saved=await prisma.$transaction(async tx=>{
      const before=await tx.labReport.findUnique({where:{id},include:reportInclude});if(!before)throw HttpError.notFound('Laboratory report');assertRevision(input.revision,before.revision);
      const targets={submit:{from:['Draft'],status:'Pending verification',label:'Submitted for verification'},verify:{from:['Pending verification'],status:'Pending approval',label:'Verified and forwarded for approval'},approve:{from:['Pending approval'],status:'Released',label:'Approved and released'},correct:{from:['Pending verification','Pending approval'],status:'Correction required',label:'Returned for correction'}};
      const next=targets[input.action];if(!next.from.includes(before.status))throw HttpError.conflict('This report cannot move to that stage. Refresh its current workflow.');
      if((input.action==='verify'||input.action==='correct'&&before.status==='Pending verification')&&!can(actor,'canVerify'))throw new HttpError(403,'Laboratory verification permission is required.');
      if((input.action==='approve'||input.action==='correct'&&before.status==='Pending approval')&&!can(actor,'canApprove'))throw new HttpError(403,'Laboratory approval permission is required.');
      if(input.action==='verify'&&!LAB_REVIEW_CHECKS.every(check=>input.checks.includes(check)))throw HttpError.badRequest('Complete every review checklist item before verification.');
      if(input.action==='approve'&&(!before.verifiedById||!LAB_REVIEW_CHECKS.every(check=>(before.reviewChecks as string[]).includes(check))))throw HttpError.conflict('A fully verified report is required for approval.');
      if(input.action==='correct'&&!input.remarks)throw HttpError.badRequest('Enter correction instructions before returning the report.');
      const changed=await tx.labReport.updateMany({where:{id,revision:input.revision,status:before.status},data:{status:next.status,revision:{increment:1},...(input.action==='verify'?{reviewChecks:input.checks,reviewRemarks:input.remarks,resultChecked:true,verifiedBy:actor.name,verifiedById:actor.id,verifiedAt:new Date()}:{}),...(input.action==='approve'?{approvalRemarks:input.remarks,approvedBy:actor.name,approvedById:actor.id,releasedAt:new Date()}:{}),...(input.action==='correct'?{reviewRemarks:input.remarks,reviewChecks:[],verifiedBy:null,verifiedById:null,verifiedAt:null}:{})}});assertRevision(1,changed.count);
      const request=await tx.labRequest.update({where:{id:before.requestId},data:{status:next.status==='Released'?'Completed':next.status==='Pending approval'?'Verified':'Result entered',revision:{increment:1}}});
      if(input.action==='approve'&&request.clinicalRequestId)await publishClinicalResults(tx,request.clinicalRequestId,actor);
      if(input.action==='approve'&&request.careRequestId){const care=await tx.careRequest.findUniqueOrThrow({where:{id:request.careRequestId}});await tx.careEvent.create({data:{orderId:care.orderId,patientNo:request.patientId,encounterNo:request.encounterId,kind:'Status update',status:'Completed',message:`Laboratory report ${id} released.`,recordedBy:actor.id,recordedName:actor.name}});}
      const after=await tx.labReport.findUniqueOrThrow({where:{id},include:reportInclude});await writeLabAudit(tx,actor,before.requestId,id,after.revision,next.label,reportDTO(before),reportDTO(after),input.remarks);return {request:requestDTO(request),report:reportDTO(await tx.labReport.findUniqueOrThrow({where:{id},include:reportInclude}))};
    });res.json(saved);
  });
  r.get('/reports/:id/history',async(req,res)=>{const report=await loadedReport(labId.parse(req.params.id)),request=await prisma.labRequest.findUniqueOrThrow({where:{id:report.requestId}});res.json((await prisma.labReport.findMany({where:{id:{not:report.id},date:{lt:report.date},status:'Released',request:{patientId:request.patientId,investigation:request.investigation}},include:reportInclude,orderBy:{date:'desc'}})).map(reportDTO));});
  r.get('/reports/:id/pdf',async(req,res)=>{const report=await loadedReport(labId.parse(req.params.id));requireReleased(report);const request=await prisma.labRequest.findUniqueOrThrow({where:{id:report.requestId}});res.set('X-Content-Type-Options','nosniff').type('application/pdf').attachment(`${report.id}.pdf`).send(laboratoryPDF(reportDTO(report),requestDTO(request)));});
  r.post('/reports/:id/print',async(req,res)=>{emptyBody.parse(req.body??{});const id=labId.parse(req.params.id),actor=actorOf(res);res.json(await prisma.$transaction(async tx=>{const report=await tx.labReport.findUnique({where:{id},include:reportInclude});if(!report)throw HttpError.notFound('Laboratory report');requireReleased(report);await tx.labReport.update({where:{id},data:{printedAt:new Date()}});await writeLabAudit(tx,actor,report.requestId,id,report.revision,'Print requested',null,{reportId:id});return reportDTO(await tx.labReport.findUniqueOrThrow({where:{id},include:reportInclude}));}));});
  r.get('/backdate-alerts',async(req,res)=>{const query=listSchema.parse(req.query);res.json((await prisma.labReport.findMany({where:{previous:{isNot:null},status:query.status},include:reportInclude,orderBy:{createdAt:'desc'}})).map(reportDTO));});
  r.get('/requests/:id/audit',async(req,res)=>res.json(await prisma.labAudit.findMany({where:{requestId:labId.parse(req.params.id)},orderBy:{createdAt:'desc'},take:100})));
  r.post('/assistant/conversations',async(req,res)=>{const input=conversationSchema.parse(req.body);await loadedReport(input.reportId);res.status(201).json(await prisma.labConversation.create({data:{...input,createdBy:actorOf(res).id}}));});
  r.get('/assistant/conversations',async(req,res)=>{const reportId=labId.parse(req.query.reportId);res.json(await prisma.labConversation.findMany({where:{reportId,createdBy:actorOf(res).id},orderBy:{updatedAt:'desc'},take:10}));});
  r.get('/assistant/conversations/:id',async(req,res)=>{const row=await prisma.labConversation.findFirst({where:{id:String(req.params.id),createdBy:actorOf(res).id},include:{messages:{orderBy:{position:'asc'}}}});if(!row)throw HttpError.notFound('Laboratory conversation');res.json({...row,messages:row.messages.map(message=>({...message,reportId:row.reportId}))});});
  r.post('/assistant/conversations/:id/messages',async(req,res)=>{
    const input=messageSchema.parse(req.body),id=String(req.params.id),actor=actorOf(res);
    res.json(await prisma.$transaction(async tx=>{
      await tx.$queryRaw`SELECT id FROM laboratory_conversations WHERE id = ${id} FOR UPDATE`;
      const conversation=await tx.labConversation.findFirst({where:{id,createdBy:actor.id}});if(!conversation)throw HttpError.notFound('Laboratory conversation');
      const report=await tx.labReport.findUniqueOrThrow({where:{id:conversation.reportId},include:reportInclude}),request=await tx.labRequest.findUniqueOrThrow({where:{id:report.requestId}});
      const previous=await tx.labReport.findMany({where:{id:{not:report.id},status:'Released',date:{lt:report.date},request:{patientId:request.patientId,investigation:request.investigation}},include:reportInclude,orderBy:{date:'desc'},take:12});
      const text=input.action==='compare'?`Matched ${previous.length} earlier released report(s) for ${request.patientName} and ${request.investigation}. Comparisons show numerical changes only.`:input.action==='history'?`Found ${previous.length} earlier released report(s) for this patient and investigation.`:input.action==='draft'?`Prepared the saved result values in ${report.id} for human review. Current status: ${report.status}.`:`Found ${report.values.length} recorded result value(s) for ${request.patientName}. Verify source units and reference ranges before interpretation.`;
      const count=await tx.labMessage.count({where:{conversationId:id}});const user=await tx.labMessage.create({data:{conversationId:id,position:count,role:'user',text:input.text}});const assistant=await tx.labMessage.create({data:{conversationId:id,position:count+1,role:'assistant',text,kind:input.action,context:asJson({report:reportDTO(report),previous:previous.map(reportDTO),engine:'Record-based assistant'})}});await tx.labConversation.update({where:{id},data:{updatedAt:new Date()}});
      return {user:{...user,reportId:report.id},assistant:{...assistant,reportId:report.id},engine:'Record-based assistant'};
    }));
  });
  r.post('/attachments',express.raw({type:'application/octet-stream',limit:'10mb'}),async(req,res)=>{
    const input=attachmentSchema.parse(req.query),content=req.body as Buffer;if(!Buffer.isBuffer(content)||!content.length||content.length>10*1024*1024)throw HttpError.badRequest('Choose a non-empty PDF, TXT or CSV file up to 10 MB.');
    let valid=false;try{valid=input.mime==='application/pdf'?content.subarray(0,5).toString()==='%PDF-':!content.includes(0)&&new TextDecoder('utf-8',{fatal:true}).decode(content).length>0;}catch{}if(!valid)throw HttpError.badRequest('File contents do not match the declared type.');
    await loadedReport(input.reportId);const row=await prisma.labAttachment.create({data:{...input,size:content.length,content:new Uint8Array(content),uploadedBy:actorOf(res).id},select:{id:true,reportId:true,name:true,mime:true,size:true,createdAt:true}});res.status(201).json(row);
  });
  r.get('/attachments',async(req,res)=>res.json(await prisma.labAttachment.findMany({where:{reportId:labId.parse(req.query.reportId)},select:{id:true,reportId:true,name:true,mime:true,size:true,createdAt:true},orderBy:{createdAt:'desc'}})));
  r.get('/attachments/:id',async(req,res)=>{const row=await prisma.labAttachment.findUnique({where:{id:String(req.params.id)}});if(!row)throw HttpError.notFound('Laboratory attachment');res.set('X-Content-Type-Options','nosniff').set('Content-Disposition',`attachment; filename*=UTF-8''${encodeURIComponent(row.name)}`).type(row.mime).send(Buffer.from(row.content));});
  return r;
}
