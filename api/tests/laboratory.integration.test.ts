import assert from 'node:assert/strict';
import {before,after,test} from 'node:test';
import {once} from 'node:events';
import {randomBytes,createHash} from 'node:crypto';
import type {Server} from 'node:http';
import {createApp} from '../src/app.js';
import {prisma} from '../src/Database/prisma.js';
import {hashPassword} from '../src/Auth/password.js';
import {hospitalToday} from '../src/Utilities/dates.js';
import {LAB_REVIEW_CHECKS} from '../src/Laboratory/validation.js';

let server:Server,base='',requestRecord:any,report:any,backdatedReport:any,conversationId='',attachmentId='';
const cookies:Record<string,string>={},ids:Record<string,string>={};const password=randomBytes(20).toString('hex'),today=hospitalToday();
const shifted=(n:number)=>{const date=new Date(today+'T00:00:00Z');date.setUTCDate(date.getUTCDate()+n);return date.toISOString().slice(0,10);};
const requestInput={patientId:'LAB-PAT-001',encounterId:'LAB-OP-001',testId:'CBC',investigation:'Complete Blood Count',sample:'Blood',doctor:'Dr. Lab Test',source:'DOCTOR',documentDate:today,testDate:today,testTime:'09:15',indication:'Source order indication',notes:'Source order notes',priority:'Urgent'};
const resultInput={date:today,values:[{parameter:'Hemoglobin',value:'13.2',unit:'g/dL',reference:'Source range A'},{parameter:'WBC',value:'8100',unit:'/µL',reference:'Source range B'},{parameter:'Platelets',value:'245000',unit:'/µL',reference:'Source range C'}],remark:'Recorded result remark',notes:'Laboratory report notes',resultChecked:true};
async function request(path:string,method='GET',body?:unknown,who='tech',origin?:string){const response=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(cookies[who]?{Cookie:cookies[who]}:{}),...(origin?{Origin:origin}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});return {status:response.status,body:await response.json().catch(()=>null),cookie:response.headers.get('set-cookie')?.split(';')[0]};}
async function getReport(id=report.id){return (await request('/laboratory/reports/'+id)).body;}
async function transition(row:any,action:string,who:string,remarks='',checks:readonly string[]=[]){return request('/laboratory/reports/'+row.id+'/transition','POST',{revision:row.revision,action,remarks,checks},who);}
async function createCollected(input:any=requestInput){const created=await request('/laboratory/requests','POST',input);assert.equal(created.status,201);const collected=await request(`/laboratory/requests/${created.body.id}/collect`,'POST',{revision:created.body.revision});assert.equal(collected.status,200);return collected.body;}
async function addResult(row:any,input:any=resultInput){const result=await request(`/laboratory/requests/${row.id}/results`,'POST',{...input,requestRevision:row.revision});assert.equal(result.status,201,JSON.stringify(result.body));return result.body.report;}
async function release(row:any){let response=await transition(row,'submit','tech');assert.equal(response.status,200);response=await transition(response.body.report,'verify','verifier','Source values checked',LAB_REVIEW_CHECKS);assert.equal(response.status,200);response=await transition(response.body.report,'approve','approver','Approved');assert.equal(response.status,200,JSON.stringify(response.body));return response.body.report;}
before(async()=>{
 if(!new URL(process.env.DATABASE_URL!).pathname.startsWith('/hms_laboratory_test_'))throw Error('Use the isolated laboratory test runner.');
 const passwordHash=await hashPassword(password);
 for(const [key,role,permissions]of [['tech','laboratory',{}],['verifier','laboratory',{canVerify:true}],['approver','laboratory',{canApprove:true}],['other','laboratory',{}],['doctor','doctor',{}],['nurse','nurse',{}],['billing','billing',{}],['pricing','pricing',{}]]){
  const account=await prisma.account.create({data:{email:`${key}@laboratory.test`,name:`${key} operator`,role:role as string,passwordHash,settings:{laboratory:permissions}}});ids[key as string]=account.id;
  const token=randomBytes(32).toString('hex');await prisma.accountSession.create({data:{accountId:account.id,tokenHash:createHash('sha256').update(token).digest('hex'),expiresAt:new Date(Date.now()+3600000)}});cookies[key as string]=`hms_session=${token}`;
 }
 for(const [number,name]of [[1,'Primary'],[2,'Other']]){const patient=await prisma.patient.create({data:{patientNo:`LAB-PAT-00${number}`,firstName:name as string,lastName:'Patient',ageYears:41,gender:'Male',mobile:'9999990000'}});await prisma.opVisit.create({data:{visitNo:`LAB-OP-00${number}`,patientId:patient.id,visitDate:new Date(today+'T00:00:00Z')}});}
 server=createApp().listen(0,'127.0.0.1');await once(server,'listening');const address=server.address();if(!address||typeof address==='string')throw Error('No test listener.');base=`http://127.0.0.1:${address.port}/api`;
});
after(async()=>{if(server){server.closeAllConnections();await new Promise<void>(resolve=>server.close(()=>resolve()));}await prisma.$disconnect();});
test('laboratory authentication and capability flags use real account settings',async()=>{
 assert.equal((await request('/laboratory/catalog','GET',undefined,'anonymous')).status,401);
 const signed=await request('/auth/login','POST',{email:'tech@laboratory.test',password,role:'laboratory'},'anonymous');assert.equal(signed.status,200);assert.equal(signed.body.role,'laboratory');cookies.tech=signed.cookie!;
 const state=await request('/laboratory/catalog');assert.equal(state.status,200);assert.deepEqual(state.body.requests,[]);assert.deepEqual(state.body.reports,[]);assert.deepEqual(state.body.capabilities,{verify:false,approve:false});
});
test('request registration stores all source fields and registered patient demographics',async()=>{
 const result=await request('/laboratory/requests','POST',requestInput);assert.equal(result.status,201);requestRecord=result.body;for(const[key,value]of Object.entries(requestInput))assert.equal(result.body[key],value,key);
 assert.equal(requestRecord.patientName,'Primary Patient');assert.equal(requestRecord.age,41);assert.equal(requestRecord.sex,'Male');assert.equal(requestRecord.mobile,'9999990000');assert.equal(requestRecord.createdBy,ids.tech);assert.equal(requestRecord.status,'Requested');assert.match(requestRecord.id,/^LAB-\d{8}$/);
});
test('request context and server-managed fields cannot be forged',async()=>{
 assert.equal((await request('/laboratory/requests','POST',{...requestInput,patientId:'MISSING'})).status,404);
 assert.equal((await request('/laboratory/requests','POST',{...requestInput,encounterId:'LAB-OP-002'})).status,400);
 for(const patch of [{patientName:'Forged patient'},{requestedAt:'2000-01-01'},{status:'Completed'},{testTime:'25:00'},{testDate:'2026-02-30'}])assert.equal((await request('/laboratory/requests','POST',{...requestInput,...patch})).status,400);
 assert.equal(await prisma.labRequest.count(),1);
});
test('requested entries can be updated with revision control and immutable patient context',async()=>{
 const update={...requestInput,sample:'Whole blood',doctor:'Dr. Updated',indication:'Updated indication',notes:'Updated source notes',priority:'Routine',testTime:'10:15',revision:requestRecord.revision};
 const result=await request(`/laboratory/requests/${requestRecord.id}`,'PUT',update);assert.equal(result.status,200);requestRecord=result.body;assert.equal(requestRecord.notes,'Updated source notes');assert.equal(requestRecord.sample,'Whole blood');assert.equal(requestRecord.revision,2);
 assert.equal((await request(`/laboratory/requests/${requestRecord.id}`,'PUT',update)).status,409);
 assert.equal((await request(`/laboratory/requests/${requestRecord.id}`,'PUT',{...update,patientId:'LAB-PAT-002',encounterId:'LAB-OP-002',revision:2})).status,400);
});
test('sample collection is recorded once with server actor and timestamp',async()=>{
 const result=await request(`/laboratory/requests/${requestRecord.id}/collect`,'POST',{revision:requestRecord.revision});assert.equal(result.status,200);requestRecord=result.body;assert.equal(requestRecord.status,'Collected');assert.equal(requestRecord.collectedBy,ids.tech);assert.ok(requestRecord.collectedAt);
 assert.equal((await request(`/laboratory/requests/${requestRecord.id}/collect`,'POST',{revision:requestRecord.revision})).status,409);
});
test('result creation saves all ordered values, notes and result-check fields',async()=>{
 report=await addResult(requestRecord);assert.equal(report.status,'Draft');assert.equal(report.version,1);assert.equal(report.revision,1);assert.equal(report.sample,false);assert.equal(report.remark,resultInput.remark);assert.equal(report.notes,resultInput.notes);assert.equal(report.resultChecked,true);assert.deepEqual(report.values,resultInput.values);assert.equal(report.audits,undefined);assert.equal(report.audit[0].actor,'tech operator');assert.equal(await prisma.labResultValue.count(),3);
});
test('results cannot be entered before collection or created twice',async()=>{
 assert.equal((await request(`/laboratory/requests/${requestRecord.id}/results`,'POST',{...resultInput,requestRevision:requestRecord.revision})).status,409);
 const row=(await request('/laboratory/requests','POST',requestInput)).body;assert.equal((await request(`/laboratory/requests/${row.id}/results`,'POST',{...resultInput,requestRevision:row.revision})).status,409);
});
test('invalid result values and forged approval metadata are rejected atomically',async()=>{
 for(const patch of [{values:[]},{values:[resultInput.values[0],resultInput.values[0]]},{date:shifted(1)},{approvedBy:'Forged'},{version:99}])assert.equal((await request(`/laboratory/reports/${report.id}/results`,'PUT',{...resultInput,revision:report.revision,...patch})).status,400);
 assert.equal((await getReport()).values.length,3);assert.equal((await getReport()).revision,1);
});
test('draft results update all editable fields without duplicating parameters',async()=>{
 const values=resultInput.values.map((v,index)=>({...v,value:index===0?'13.5':v.value}));const result=await request(`/laboratory/reports/${report.id}/results`,'PUT',{...resultInput,values,remark:'Updated remark',notes:'Updated report notes',resultChecked:false,revision:report.revision});assert.equal(result.status,200);report=result.body.report;assert.equal(report.notes,'Updated report notes');assert.equal(report.remark,'Updated remark');assert.equal(report.values[0].value,'13.5');assert.equal(report.resultChecked,false);assert.equal(report.version,1);assert.equal(report.revision,2);assert.equal(await prisma.labResultValue.count({where:{reportId:report.id}}),3);
});
test('backdated reports require matching previous context, a valid date and reason',async()=>{
 const row=await createCollected();const base={...resultInput,date:shifted(-1),requestRevision:row.revision},previous={patientId:row.patientId,investigation:row.investigation,doctor:row.doctor,date:shifted(-2),sample:'Blood',reason:'Delayed source entry'};
 for(const patch of [{},{previous:{...previous,patientId:'LAB-PAT-002'}},{previous:{...previous,investigation:'Different test'}},{previous:{...previous,date:today}},{previous:{...previous,reason:' '}}])assert.equal((await request(`/laboratory/requests/${row.id}/results`,'POST',{...base,...patch})).status,400);
 backdatedReport=await addResult(row,{...resultInput,date:shifted(-1),previous});assert.deepEqual(backdatedReport.previous,previous);assert.equal((await request('/laboratory/backdate-alerts')).body.length,1);
});
test('draft PDFs and print actions are blocked by the backend',async()=>{
 assert.equal((await request(`/laboratory/reports/${report.id}/pdf`)).status,409);assert.equal((await request(`/laboratory/reports/${report.id}/print`,'POST',{})).status,409);
});
test('report submission cannot skip review or approval',async()=>{
 assert.equal((await transition(report,'approve','approver')).status,409);const result=await transition(report,'submit','tech');assert.equal(result.status,200);report=result.body.report;assert.equal(report.status,'Pending verification');assert.equal((await transition(report,'approve','approver')).status,409);
});
test('verification requires an authorized account and every checklist field',async()=>{
 assert.equal((await transition(report,'verify','tech','',LAB_REVIEW_CHECKS)).status,403);assert.equal((await transition(report,'verify','verifier','',LAB_REVIEW_CHECKS.slice(1))).status,400);
 const result=await transition(report,'verify','verifier','Verified against source',LAB_REVIEW_CHECKS);assert.equal(result.status,200);report=result.body.report;assert.equal(report.status,'Pending approval');assert.equal(report.verifiedBy,'verifier operator');assert.equal(report.verifiedById,ids.verifier);assert.ok(report.verifiedAt);assert.deepEqual(report.reviewChecks,LAB_REVIEW_CHECKS);
});
test('approval permissions and correction instructions are enforced',async()=>{
 assert.equal((await transition(report,'approve','verifier')).status,403);assert.equal((await transition(report,'correct','approver',' ')).status,400);
 const result=await transition(report,'correct','approver','Confirm the reported units');assert.equal(result.status,200);report=result.body.report;assert.equal(report.status,'Correction required');assert.equal(report.verifiedBy,null);assert.deepEqual(report.reviewChecks,[]);assert.equal(report.reviewRemarks,'Confirm the reported units');
});
test('saving a requested correction increments the document version and preserves identity',async()=>{
 const id=report.id;const result=await request(`/laboratory/reports/${id}/results`,'PUT',{...resultInput,notes:'Corrected notes',revision:report.revision});assert.equal(result.status,200);report=result.body.report;assert.equal(report.id,id);assert.equal(report.version,2);assert.equal(report.status,'Draft');assert.equal(report.notes,'Corrected notes');
});
test('only a fully verified report can be approved and released',async()=>{
 report=await release(report);assert.equal(report.status,'Released');assert.equal(report.approvedById,ids.approver);assert.equal(report.approvedBy,'approver operator');assert.ok(report.releasedAt);assert.equal((await request('/laboratory/requests/'+report.requestId)).body.status,'Completed');
});
test('released results are immutable and stale writes are rejected',async()=>{
 assert.equal((await request(`/laboratory/reports/${report.id}/results`,'PUT',{...resultInput,revision:report.revision})).status,409);assert.equal((await transition(report,'correct','approver','Change')).status,409);assert.equal((await transition({...report,revision:1},'submit','tech')).status,409);
});
test('released PDF output uses stored results without demonstration markings',async()=>{
 const response=await fetch(base+`/laboratory/reports/${report.id}/pdf`,{headers:{Cookie:cookies.tech}});assert.equal(response.status,200);assert.match(response.headers.get('Content-Type')!,/application\/pdf/);const pdf=await response.text();assert.ok(pdf.startsWith('%PDF-1.4'));assert.ok(pdf.includes(report.id));assert.ok(pdf.includes('Primary Patient'));assert.ok(pdf.includes('245000'));assert.ok(!pdf.includes('DEMONSTRATION'));
});
test('printing is recorded without changing the released content revision',async()=>{
 const result=await request(`/laboratory/reports/${report.id}/print`,'POST',{});assert.equal(result.status,200);assert.equal(result.body.revision,report.revision);assert.ok(result.body.printedAt);assert.equal(result.body.audit.at(-1).action,'Print requested');
});
test('historical comparisons include only earlier released matching patient/test reports',async()=>{
 assert.equal((await request(`/laboratory/reports/${report.id}/history`)).body.length,0);backdatedReport=await release(backdatedReport);
 const other=await createCollected({...requestInput,patientId:'LAB-PAT-002',encounterId:'LAB-OP-002'});await release(await addResult(other,{...resultInput,date:shifted(-1),previous:{patientId:other.patientId,investigation:other.investigation,doctor:other.doctor,date:shifted(-2),sample:other.sample,reason:'Historical entry'}}));
 const result=await request(`/laboratory/reports/${report.id}/history`);assert.deepEqual(result.body.map((r:any)=>r.id),[backdatedReport.id]);
});
test('doctor order imports are explicit, idempotent and preserve all source fields',async()=>{
 const source={id:'INV-LAB-TEST',patientId:'LAB-PAT-001',encounterId:'LAB-OP-001',date:today,testDate:today,testTime:'11:20',doctor:'Dr. Source',indication:'Source clinical indication',notes:'Source laboratory notes',priority:'Urgent',status:'Requested',tests:[{id:'CBC',name:'CBC source test',specimen:'Blood'},{id:'GLUCOSE',name:'Glucose source test',specimen:'Blood'}]};
 await prisma.clinicalDataset.create({data:{kind:'lab-requests',revision:1,payload:[source]}});assert.equal((await request('/laboratory/requests/sync','POST',{})).body.imported,2);assert.equal((await request('/laboratory/requests/sync','POST',{})).body.imported,0);
 const rows=await prisma.labRequest.findMany({where:{clinicalRequestId:source.id}});assert.equal(rows.length,2);assert.ok(rows.every(row=>row.indication===source.indication&&row.notes===source.notes&&row.priority==='Urgent'&&row.encounterId===source.encounterId));
});
test('multi-test doctor requests are published only when every report is released',async()=>{
 const rows=await prisma.labRequest.findMany({where:{clinicalRequestId:'INV-LAB-TEST'},orderBy:{testId:'asc'}});
 for(const[index,row]of rows.entries()){
  const collected=await request(`/laboratory/requests/${row.id}/collect`,'POST',{revision:row.revision});assert.equal(collected.status,200);await release(await addResult(collected.body,{...resultInput,values:[{parameter:row.investigation,value:'Recorded value',unit:'Source unit',reference:'Source range'}]}));
  const dataset=await prisma.clinicalDataset.findUniqueOrThrow({where:{kind:'lab-requests'}}),source=(dataset.payload as any[])[0];if(index===0){assert.equal(source.status,'Requested');assert.equal(source.report,undefined);}else{assert.equal(source.status,'Result ready');assert.equal(source.report.sample,false);assert.equal(source.report.values.length,2);assert.equal(source.report.patientId,'LAB-PAT-001');}
 }
});
test('invalid upstream context is skipped without creating patients or substituting encounters',async()=>{
 const dataset=await prisma.clinicalDataset.findUniqueOrThrow({where:{kind:'lab-requests'}});await prisma.clinicalDataset.update({where:{kind:'lab-requests'},data:{payload:[...(dataset.payload as any[]),{id:'INV-BAD',patientId:'LAB-PAT-001',encounterId:'LAB-OP-002',date:today,doctor:'Dr Test',tests:[{id:'CBC',name:'CBC',specimen:'Blood'}]}]}});const result=await request('/laboratory/requests/sync','POST',{});assert.equal(result.body.imported,0);assert.equal(await prisma.labRequest.count({where:{clinicalRequestId:'INV-BAD'}}),0);assert.equal(await prisma.patient.count(),2);
});
test('forwarded nursing investigations appear once in the laboratory worklist',async()=>{
 const care=await prisma.careRequest.create({data:{orderId:'CARE-LAB-TEST',patientNo:'LAB-PAT-001',encounterNo:'LAB-OP-001',notes:'Nurse collection remarks',recordedBy:ids.nurse,recordedName:'Nurse Test',source:{kind:'Investigation',title:'Nursing forwarded investigation',orderedName:'Dr. Source',instructions:'Source instructions'}}});
 const sync=await request('/laboratory/requests/sync','POST',{});assert.equal(sync.body.imported,1);await request('/laboratory/requests/sync','POST',{});const row=await prisma.labRequest.findUniqueOrThrow({where:{careRequestId:care.id}});assert.equal(row.source,'NURSE');assert.equal(row.notes,'Nurse collection remarks');assert.equal(row.investigation,'Nursing forwarded investigation');
});
test('assistant conversations persist references, prompts and contextual record responses',async()=>{
 const created=await request('/laboratory/assistant/conversations','POST',{reportId:report.id,reference:report.requestId});assert.equal(created.status,201);conversationId=created.body.id;
 const sent=await request(`/laboratory/assistant/conversations/${conversationId}/messages`,'POST',{action:'compare',text:'Compare the previous CBC report.'});assert.equal(sent.status,200);assert.equal(sent.body.user.text,'Compare the previous CBC report.');assert.equal(sent.body.assistant.kind,'compare');assert.equal(sent.body.engine,'Record-based assistant');const loaded=await request('/laboratory/assistant/conversations/'+conversationId);assert.equal(loaded.body.messages.length,2);assert.equal(loaded.body.messages[1].context.previous.length,1);assert.equal(loaded.body.messages[1].context.previous[0].id,backdatedReport.id);
});
test('private conversations cannot be read or extended by another staff account',async()=>{
 assert.equal((await request('/laboratory/assistant/conversations/'+conversationId,'GET',undefined,'other')).status,404);assert.equal((await request(`/laboratory/assistant/conversations/${conversationId}/messages`,'POST',{action:'analyse',text:'Read report'},'other')).status,404);
});
test('report attachments persist exact bytes and validated metadata',async()=>{
 const bytes=Buffer.from('%PDF-1.4\nLaboratory attachment\n%%EOF');const response=await fetch(base+`/laboratory/attachments?reportId=${report.id}&name=source.pdf&mime=application%2Fpdf`,{method:'POST',headers:{Cookie:cookies.tech,'Content-Type':'application/octet-stream'},body:bytes});assert.equal(response.status,201);const saved=await response.json();attachmentId=saved.id;assert.equal(saved.size,bytes.length);assert.equal(saved.reportId,report.id);const read=await fetch(base+'/laboratory/attachments/'+attachmentId,{headers:{Cookie:cookies.tech}});assert.deepEqual(Buffer.from(await read.arrayBuffer()),bytes);assert.equal((await request('/laboratory/attachments?reportId='+report.id)).body.length,1);
});
test('invalid attachment content and path-like names are rejected',async()=>{
 for(const[name,mime,bytes]of [['fake.pdf','application/pdf',Buffer.from('Not a PDF')],['source.txt','text/plain',Buffer.from([0xff,0xff])],['../source.txt','text/plain',Buffer.from('text')]]){const response=await fetch(base+'/laboratory/attachments?'+new URLSearchParams({reportId:report.id,name:name as string,mime:mime as string}),{method:'POST',headers:{Cookie:cookies.tech,'Content-Type':'application/octet-stream'},body:bytes as Buffer});assert.equal(response.status,400);}assert.equal(await prisma.labAttachment.count(),1);
});
test('other workspaces cannot access laboratory patient data and laboratory users cannot read general patient lists',async()=>{
 for(const role of ['doctor','nurse','billing','pricing'])assert.equal((await request('/laboratory/catalog','GET',undefined,role)).status,403);assert.equal((await request('/patients')).status,403);assert.equal((await request('/laboratory/requests','POST',requestInput,'tech','https://untrusted.example')).status,403);
});
test('concurrent result edits accept one revision and retain the winning values',async()=>{
 const row=await createCollected(),draft=await addResult(row);const results=await Promise.all(['A','B'].map(remark=>request(`/laboratory/reports/${draft.id}/results`,'PUT',{...resultInput,remark,revision:draft.revision})));assert.deepEqual(results.map(result=>result.status).sort(),[200,409]);assert.equal((await getReport(draft.id)).revision,2);
});
test('audit snapshots retain prior values and authenticated actor identities',async()=>{
 const rows=(await request(`/laboratory/requests/${report.requestId}/audit`)).body;assert.ok(rows.some((row:any)=>row.action==='Approved and released'&&row.actorId===ids.approver));assert.ok(rows.some((row:any)=>row.action==='Verified and forwarded for approval'&&row.actorId===ids.verifier));const correction=rows.find((row:any)=>row.action==='Result corrected / updated'&&row.snapshot.before.status==='Correction required');assert.ok(correction);assert.equal(correction.snapshot.after.version,2);assert.equal(correction.snapshot.after.audits,undefined);
});
test('release cannot overwrite an external doctor report and rolls back the laboratory transition',async()=>{
 const dataset=await prisma.clinicalDataset.findUniqueOrThrow({where:{kind:'lab-requests'}});
 const source={id:'INV-EXTERNAL-COLLISION',patientId:'LAB-PAT-001',encounterId:'LAB-OP-001',date:today,testDate:today,testTime:'10:00',doctor:'Dr. Source',status:'Requested',tests:[{id:'CBC',name:'Collision test',specimen:'Blood'}]};
 await prisma.clinicalDataset.update({where:{kind:'lab-requests'},data:{payload:[...(dataset.payload as any[]),source]}});await request('/laboratory/requests/sync','POST',{});
 const row=await prisma.labRequest.findFirstOrThrow({where:{clinicalRequestId:source.id}}),collected=await request(`/laboratory/requests/${row.id}/collect`,'POST',{revision:row.revision});let native=await addResult(collected.body);native=(await transition(native,'submit','tech')).body.report;native=(await transition(native,'verify','verifier','Checked',LAB_REVIEW_CHECKS)).body.report;
 const current=await prisma.clinicalDataset.findUniqueOrThrow({where:{kind:'lab-requests'}});await prisma.clinicalDataset.update({where:{kind:'lab-requests'},data:{payload:(current.payload as any[]).map(item=>item.id===source.id?{...item,status:'Result ready',report:{id:'EXTERNAL-REPORT',sample:false}}:item)}});
 assert.equal((await transition(native,'approve','approver')).status,409);assert.equal((await getReport(native.id)).status,'Pending approval');assert.equal((await request('/laboratory/requests/'+row.id)).body.status,'Verified');const unchanged=await prisma.clinicalDataset.findUniqueOrThrow({where:{kind:'lab-requests'}});assert.equal((unchanged.payload as any[]).find(item=>item.id===source.id).report.id,'EXTERNAL-REPORT');
});
test('an existing draft retains its original report date without inventing a new backdate reason',async()=>{
 const row=await createCollected(),draft=await addResult(row);
 await prisma.labReport.update({where:{id:draft.id},data:{date:new Date(shifted(-1)+'T00:00:00Z')}});
 const result=await request(`/laboratory/reports/${draft.id}/results`,'PUT',{...resultInput,date:shifted(-1),notes:'Updated after the original report day',revision:draft.revision});assert.equal(result.status,200);assert.equal(result.body.report.date,shifted(-1));assert.equal(result.body.report.previous,undefined);
});
