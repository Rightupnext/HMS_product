import 'dotenv/config';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {PrismaClient} from '@prisma/client';
const db=new PrismaClient(),s=JSON.parse(readFileSync('D:/Codex-HMS-Runtime/local-secrets.json','utf8')),base='http://127.0.0.1:4000/api';
const checks=[];
async function login(role,email,password){const r=await fetch(base+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({role,email,password})});assert.equal(r.status,200);return r.headers.get('set-cookie').split(';')[0]}
async function request(cookie,path,method='GET',body){const r=await fetch(base+path,{method,headers:{Cookie:cookie,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});const value=await r.json().catch(()=>null);return{status:r.status,value}}
try{
 const n=await login('nurse',s.nurseEmail,s.nursePassword),d=await login('doctor',s.doctorEmail,s.doctorPassword),f=await login('front-office',s.frontOfficeEmail,s.frontOfficePassword);
 const w=await request(n,'/nurse/workspace');assert.equal(w.status,200);assert(w.value.patients.length);const p=w.value.patients.find(p=>p.active);assert(p);const context={patientNo:p.patientNo,encounterNo:p.encounterNo};checks.push('Nurse login loads explicitly assigned canonical hospital encounters.');
 for(const path of ['/patients','/ip-admissions','/doctor/state'])assert.equal((await request(n,path)).status,403);
 for(const c of [d,f])assert.equal((await request(c,'/nurse/workspace')).status,403);
 assert.equal((await request(n,'/nurse/patient?patientNo=UNASSIGNED&encounterNo=UNKNOWN')).status,403);checks.push('Role boundaries and unassigned patient access denied.');
 const data={measuredAt:new Date(Date.now()-120000).toISOString(),height:165,weight:68,systolic:122,diastolic:78,pulse:76,temperature:37,spo2:98,respiratoryRate:18,notes:'Synthetic nursing QA measurements'};
 assert.equal((await request(n,'/nurse/records','POST',{...context,kind:'vitals',data:{...data,spo2:101}})).status,400);
 assert.equal((await request(n,'/nurse/records','POST',{...context,kind:'vitals',data:{...data,measuredAt:new Date(Date.now()+3600000).toISOString()}})).status,400);
 assert.equal((await request(n,'/nurse/records','POST',{...context,patientNo:'UNASSIGNED',kind:'vitals',data})).status,403);checks.push('Invalid measurements, future times and patient mismatch rejected.');
 const saved=await request(n,'/nurse/records','POST',{...context,kind:'vitals',data});assert.equal(saved.status,201);const id=saved.value.id;
 const corrected=await request(n,'/nurse/records/'+id,'PUT',{revision:1,data:{...data,systolic:124},reason:'Synthetic QA correction'});assert.equal(corrected.status,200);assert.equal(corrected.value.revision,2);
 assert.equal((await request(n,'/nurse/records/'+id,'PUT',{revision:1,data,reason:'Stale correction'})).status,409);
 assert.equal((await request(n,'/nurse/records/'+id,'PUT',{revision:2,data,reason:''})).status,400);
 const audit=await db.clinicalAudit.findFirst({where:{kind:'nursing',action:'CORRECT'},orderBy:{createdAt:'desc'}});assert.equal(audit.payload.before.data.systolic,122);assert.equal(audit.payload.after.data.systolic,124);checks.push('Vital correction is version checked, reason required, originals preserved in audit.');
 const a=await request(n,'/nurse/records','POST',{...context,kind:'assessment',data:{measuredAt:data.measuredAt,type:'General assessment',reason:'Synthetic QA review',observations:'Synthetic QA observations',findings:'Synthetic QA findings'}});assert.equal(a.status,201);
 const reread=await request(n,'/nurse/workspace');assert(reread.value.records.some(r=>r.id===id&&r.data.systolic===124));assert(reread.value.records.some(r=>r.id===a.value.id));checks.push('Assessment and corrected vital signs persist on reload.');
 const doctor=await request(d,'/doctor/nursing/records?'+new URLSearchParams(context));assert.equal(doctor.status,200);assert(doctor.value.some(r=>r.id===id));assert.equal((await request(f,'/doctor/nursing/records?'+new URLSearchParams(context))).status,403);checks.push('Doctor reads nursing observations in the same encounter; front office denied.');
 const closed=await db.opVisit.findFirst({where:{status:'COMPLETED'},include:{patient:true}});if(closed){const account=await db.account.findUniqueOrThrow({where:{email:s.nurseEmail}});const assignment=await db.nurseAssignment.create({data:{nurseId:account.id,patientNo:closed.patient.patientNo,encounterNo:closed.visitNo}});try{assert.equal((await request(n,'/nurse/records','POST',{patientNo:closed.patient.patientNo,encounterNo:closed.visitNo,kind:'vitals',data})).status,409)}finally{await db.nurseAssignment.delete({where:{id:assignment.id}})}checks.push('Completed encounters reject nursing writes.');}
 writeFileSync('D:/Codex-HMS-Runtime/nursing-test-results.json',JSON.stringify({at:new Date().toISOString(),checks},null,2));console.log('PASS '+checks.length+' nursing backend checks.');for(const c of checks)console.log('PASS '+c);
}finally{await db.$disconnect()}
