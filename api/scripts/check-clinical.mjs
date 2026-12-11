import assert from 'node:assert/strict';
import {prisma} from '../dist/Database/prisma.js';
import {createApp} from '../dist/app.js';
const data={},audits=[],files=new Map();const op={id:'op1',visitNo:'ENC-QA',patientId:'p1',status:'WAITING'};
prisma.accountSession.findUnique=async({where})=>({expiresAt:new Date(Date.now()+100000),account:{id:'actor1',active:true,name:'QA Doctor',role:where.tokenHash==='b3f4a3b1c'?'front-office':'doctor'}});
// All persistence dependencies are controlled; this is not a MySQL acceptance test.
prisma.clinicalFile.create=async({data:d})=>{const record={...d,addedAt:new Date(),deletedAt:null};files.set(d.id,record);return record};
prisma.clinicalFile.findUnique=async({where})=>files.get(where.id)??null;
prisma.clinicalFile.update=async({where,data:d})=>{Object.assign(files.get(where.id),d);return files.get(where.id)};
prisma.clinicalFile.findMany=async()=>[...files.values()].filter(f=>!f.deletedAt).map(({content,...f})=>f);
prisma.clinicalDataset.findMany=async()=>Object.values(data);
prisma.clinicalDataset.findUnique=async({where})=>data[where.kind]??null;
prisma.clinicalDataset.create=async({data:d})=>data[d.kind]=structuredClone(d);
prisma.clinicalDataset.updateMany=async({where,data:d})=>{if(data[where.kind]?.revision!==where.revision)return{count:0};data[where.kind]={...data[where.kind],...structuredClone(d)};return{count:1}};
prisma.patient.findUnique=async({where})=>where.patientNo==='PT-QA'?{id:'p1',patientNo:'PT-QA'}:null;
prisma.opVisit.findUnique=async({where})=>where.visitNo===op.visitNo?op:null;
prisma.opVisit.update=async({data:d})=>Object.assign(op,d);
prisma.clinicalAudit.create=async({data:d})=>{audits.push(d);return d};
prisma.clinicalAudit.findMany=async()=>audits;
prisma.$transaction=async fn=>{const snapshot=structuredClone(data),count=audits.length,oldOp=structuredClone(op);try{return await fn(prisma)}catch(e){for(const k of Object.keys(data))delete data[k];Object.assign(data,snapshot);audits.length=count;Object.assign(op,oldOp);throw e}};
const server=createApp().listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const url=`http://127.0.0.1:${server.address().port}/api`;
const call=(path,method='GET',body)=>fetch(url+path,{method,headers:{'Content-Type':'application/json',Cookie:'hms_session=test'},...(body?{body:JSON.stringify(body)}:{})});
const notes={complaints:'Headache',examination:'Exam recorded',diagnosis:'Clinician assessment',prescription:'',investigations:'',advice:'',followup:''};const visit={id:'ENC-QA',number:'ENC-QA',patientId:'PT-QA',date:'2026-10-26',time:'09:00 AM',type:'OP',token:1,status:'In progress',approved:false,checklist:false,notes};
try{
 assert.equal((await call('/doctor/state')).status,200);
 assert.equal((await call('/doctor/state/visits','PUT',{revision:0,payload:[visit]})).status,200);assert.equal(op.status,'IN_CONSULTING');assert.equal(audits.length,1);
 assert.equal((await call('/doctor/state/visits','PUT',{revision:0,payload:[visit]})).status,409);
 assert.equal((await call('/doctor/state/visits','PUT',{revision:1,payload:[{...visit,patientId:'PT-OTHER'}]})).status,409);
 assert.equal((await call('/doctor/state/visits','PUT',{revision:1,payload:[{...visit,approved:true}]})).status,400);
 const approved={...visit,approved:true,checklist:true};assert.equal((await call('/doctor/state/visits','PUT',{revision:1,payload:[approved]})).status,200);
 assert.equal((await call('/doctor/state/visits','PUT',{revision:2,payload:[{...approved,notes:{...notes,diagnosis:'changed'}}]})).status,409);
 assert.equal((await call('/doctor/state/visits','PUT',{revision:2,payload:[{...approved,status:'Completed'}]})).status,200);assert.equal(op.status,'COMPLETED');assert.equal(audits.length,3);
 assert.equal((await call('/doctor/state/prescriptions','PUT',{revision:0,payload:[{id:'RX-QA',patientId:'PT-QA',encounterId:'ENC-QA',status:'Authorised',items:[]}]})).status,400);
 assert.equal((await call('/doctor/state/lab-requests','PUT',{revision:0,payload:[{id:'INV-QA',patientId:'PT-QA',encounterId:'ENC-QA',status:'Reviewed',tests:[{id:'CBC',name:'CBC'}],indication:'QA'}]})).status,400);
 assert.equal((await call('/doctor/audit')).status,200);
 const query=new URLSearchParams({id:'FILE-QA',patientId:'PT-QA',encounterId:'PATIENT',name:'QA report',originalName:'report.pdf',mime:'application/pdf'});const upload=body=>fetch(url+'/doctor/files?'+query,{method:'POST',headers:{'Content-Type':'application/octet-stream',Cookie:'hms_session=test'},body});assert.equal((await upload('invalid bytes')).status,400);assert.equal((await upload('%PDF-1.4\nQA document')).status,201);assert.equal((await call('/doctor/files/FILE-QA')).headers.get('x-content-type-options'),'nosniff');assert.equal((await call('/doctor/files/FILE-QA','DELETE')).status,204);assert.equal((await call('/doctor/files/FILE-QA')).status,404);

 console.log('PASS clinical server save/load, optimistic conflict, patient identity guard, approval validation, immutable signed notes, queue completion, audit and unsafe authorisation/result rejection (mock DB)');
}finally{server.close();await prisma.$disconnect()}
