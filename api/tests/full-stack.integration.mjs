// Run only through scripts/run-isolated-integration.mjs: it creates a fresh,
// loopback-only MySQL database and never uses the installed HMS database.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createApp} from '../dist/app.js';
import {prisma} from '../dist/Database/prisma.js';
import {hashPassword} from '../dist/Auth/password.js';
if(process.env.HMS_ISOLATED_TEST!=='1'||!process.env.DATABASE_URL?.includes(':3308/hms_integration'))throw Error('Use the isolated integration runner.');
const roles=['doctor','front-office','nurse','pharmacy','billing','pricing','laboratory','ot','central-store','super-admin','management'];
const password='Local-test-'+randomUUID();const hash=await hashPassword(password);const accounts={};const cookies={};const checks=[];
const server=createApp().listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const base='http://127.0.0.1:'+server.address().port+'/api';
async function request(role,path,method='GET',body){const res=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(cookies[role]?{Cookie:cookies[role]}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});const value=res.status===204?null:await res.json().catch(()=>null);return {status:res.status,value,headers:res.headers}}
function ok(r,status=200){assert.equal(r.status,status,JSON.stringify(r.value));return r.value}
function pass(name){checks.push(name);console.log('PASS '+name)}
async function save(kind,data,id=randomUUID()){return ok(await request('super-admin','/super-admin/records','POST',{id,kind,data}))}
try{
 assert.equal((await request('none','/patients')).status,401);
 for(const role of roles){accounts[role]=await prisma.account.create({data:{email:`integration-${role}@cdfc.local`,name:`Integration ${role}`,role,passwordHash:hash,settings:{}}});const res=await request(role,'/auth/login','POST',{email:accounts[role].email,password,role});ok(res);cookies[role]=res.headers.get('set-cookie').split(';')[0]}
 const endpoints={'doctor':'/doctor/state','front-office':'/patients','nurse':'/nurse/workspace','pharmacy':'/pharmacy','billing':'/billing/bills','pricing':'/pricing/catalog','laboratory':'/laboratory/requests','ot':'/ot/state','central-store':'/central-store/snapshot','super-admin':'/super-admin/state','management':'/management/datasets/visits'};
 for(const role of roles)ok(await request(role,endpoints[role]));pass('All eleven roles authenticate and load their database workspace');
 assert.equal((await request('pharmacy','/doctor/state')).status,403);assert.equal((await request('nurse','/super-admin/state')).status,403);pass('Cross-workspace reads rejected');
 assert.equal((await request('management','/super-admin/state')).status,403);
 assert.equal((await request('management','/patients','POST',{})).status,403);
 assert.equal((await request('doctor','/management/datasets/bills')).status,403);
 assert.equal((await request('management','/management/datasets/audit')).status,404);
 assert.equal((await request('management','/management/datasets/visits','PUT',{})).status,405);
 const mg=ok(await request('management','/management/datasets/bills'));assert.ok(Array.isArray(mg.rows));assert.ok(mg.rows.every(r=>!('notes' in r)));
 ok(await request('management','/management/output-authorize','POST',{action:'Export'}),204);
 pass('Management role loads bounded read-only reports; workspace, source and mutation bypasses rejected');
 const dep=await save('departments',{Code:'QA-DEP',Name:'Integration Department',Type:'Clinical',Status:'Active'});
 assert.ok(ok(await request('front-office','/reference/departments')).some(d=>d.name==='Integration Department'));
 const doc=await save('doctors',{Code:'QA-DOC',Name:'Integration Doctor',Department:'Integration Department',Status:'Active'});
 assert.ok(ok(await request('front-office','/reference/doctors')).some(d=>d.name==='Integration Doctor'));
 await save('doctors',{Code:'QA-DOC',Name:'Integration Doctor Updated',Department:'Integration Department',Status:'Active'},doc.id);
 assert.ok(ok(await request('front-office','/reference/doctors')).some(d=>d.name==='Integration Doctor Updated'));
 const state=ok(await request('super-admin','/super-admin/state'));assert.equal(state.records.filter(r=>r.kind==='doctors'&&r.data.Code==='QA-DOC').length,1);pass('Admin department/doctor creates and edits synchronize without duplicate rows');
 const badId=randomUUID();assert.equal((await request('super-admin','/super-admin/records','POST',{id:badId,kind:'doctors',data:{Code:'QA-BAD',Name:'Invalid',Department:'Missing',Status:'Active'}})).status,400);assert.equal(await prisma.adminRecord.count({where:{id:badId}}),0);pass('Invalid master relation rolls back both registry and domain write');
 const ward=await save('wards',{Code:'QAW',Name:'Integration Ward',Type:'GENERAL',Tariff:100,Status:'Active'});
 await save('rooms',{Code:'QA-RM',Name:'QA Room',Ward:'Integration Ward',Status:'Active'});
 const bed=await save('beds',{Code:'QA-BED',Name:'Q1',Room:'QA-RM',Status:'Active'});
 const date=new Date().toISOString().slice(0,10);
 const patient=ok(await request('front-office','/patients','POST',{firstName:'Integration Patient',age:35,gender:'Female',mobile:'9876543210',opVisit:true,consultant:'Integration Doctor Updated',department:'Integration Department',visitDate:date,purpose:'Software integration test',communication:{},permanent:{},sameAddress:false}),201);
 const visit=ok(await request('doctor','/op-visits?search='+patient.id)).items[0];assert.ok(visit);
 const admission=ok(await request('front-office','/ip-admissions','POST',{patientId:patient.id,bed:'QA-BED',doctor:'Integration Doctor Updated',admittedAt:date+'T10:00',reason:'Software integration test'}),201);
 assert.equal((await request('super-admin','/super-admin/records','POST',{...bed,data:{...bed.data,Status:'Inactive'}})).status,409);
 assert.equal((await request('super-admin','/super-admin/records','POST',{...ward,data:{...ward.data,Status:'Inactive'}})).status,409);pass('Registration -> doctor queue -> IP admission; occupied master changes blocked');
 await prisma.nurseAssignment.create({data:{nurseId:accounts.nurse.id,patientNo:patient.id,encounterNo:admission.id}});
 const vital={measuredAt:new Date().toISOString(),height:null,weight:null,systolic:120,diastolic:80,pulse:72,temperature:null,spo2:null,respiratoryRate:null,notes:'Software test only'};
 ok(await request('nurse','/nurse/records','POST',{patientNo:patient.id,encounterNo:admission.id,kind:'vitals',data:vital}),201);
 const clinicalNursing=ok(await request('super-admin','/super-admin/datasets/nursing'));assert.ok(clinicalNursing.rows.some(r=>r.patientNo===patient.id));pass('Assigned nurse vital entry persists and appears in administration oversight');
 await save('referralTypes',{Code:'QA-REF',Name:'Integration Referral',Status:'Active'});await save('investigations',{Code:'QA-LAB',Name:'Integration Investigation','Sample Type':'Serum',Status:'Active'});await save('diagnoses',{'ICD Code':'QA-ICD','Diagnosis Name':'Software-only example',Status:'Active'});
 assert.ok(ok(await request('front-office','/master-catalog')).records.some(r=>r.kind==='referralTypes'&&r.data.Code==='QA-REF'));assert.ok(ok(await request('doctor','/master-catalog')).records.some(r=>r.kind==='diagnoses'&&r.data['ICD Code']==='QA-ICD'));assert.ok(ok(await request('laboratory','/master-catalog')).records.some(r=>r.kind==='investigations'&&r.data.Code==='QA-LAB'));pass('Referral, diagnosis and investigation catalogs reach their operational forms');
 await save('categories',{Code:'QA-CAT',Name:'Integration Category',Status:'Active'});await save('locations',{Code:'QA-LOC',Name:'Integration Store','Store Type':'Main Store',Status:'Active'});await save('items',{Code:'QA-ITEM',Name:'Integration Item','Item Category':'Integration Category','Default Store Location':'Integration Store','Unit of Measure':'Each','Reorder Level':2,Status:'Active'});
 assert.ok(await prisma.csItem.findUnique({where:{code:'QA-ITEM'}}));
 const indent=ok(await request('central-store','/central-store/indents','POST',{data:{department:'Integration Department',requiredBy:'2099-12-31',priority:'Normal',purpose:'Integration review',items:[{itemId:'QA-ITEM',requested:5,remarks:''}]},submit:true}),201);
 const indentNo=indent.id;
 assert.equal((await request('central-store','/central-store/indents/'+indentNo+'/decision','POST',{approve:true,lines:[{itemId:'QA-ITEM',approved:6}],reason:''})).status,400);
 ok(await request('central-store','/central-store/indents/'+indentNo+'/decision','POST',{approve:true,lines:[{itemId:'QA-ITEM',approved:3}],reason:'Reviewed quantity'}));
 const approvedIndent=await prisma.csIndent.findUnique({where:{indentNo},include:{items:true}});assert.equal(approvedIndent.status,'Approved');assert.equal(approvedIndent.items[0].approvedQty,3);
 assert.equal((await request('central-store','/central-store/indents/'+indentNo+'/decision','POST',{approve:false,lines:[],reason:'Repeat decision'})).status,409);
 const rejection=ok(await request('central-store','/central-store/indents','POST',{data:{department:'Integration Department',requiredBy:'2099-12-31',priority:'Normal',purpose:'Integration rejection',items:[{itemId:'QA-ITEM',requested:2,remarks:''}]},submit:true}),201);
 assert.equal((await request('central-store','/central-store/indents/'+rejection.id+'/decision','POST',{approve:false,lines:[],reason:''})).status,400);
 ok(await request('central-store','/central-store/indents/'+rejection.id+'/decision','POST',{approve:false,lines:[],reason:'Not required'}));
 assert.equal((await prisma.csIndent.findUnique({where:{indentNo:rejection.id}})).status,'Rejected');pass('Department indent submit, bounded approval, rejection reason and repeat-decision protection');

 await save('billing',{Code:'QA-PRICE',Name:'Integration Price',Category:'procedure','Default Price':150,Status:'Active'});
 assert.ok(ok(await request('pricing','/pricing/catalog')).prices.some(r=>r.code==='QA-PRICE'&&r.amountPaise===15000));pass('Store inventory master and billing price synchronize to existing domain catalogs');
 const medicine=await save('drugs',{Code:'QA-MED',Name:'Software Test Medicine','Generic Name':'Software example',Strength:'Test only','Dosage Form':'Tablet',Route:'Oral','Prescription Requirement':'Required',Status:'Active'});
 assert.ok(ok(await request('pharmacy','/pharmacy')).masters.some(r=>r.code==='QA-MED'));
 const pkg=await save('packages',{Code:'QA-PACK',Name:'Integration Package','Package Price':100,'Valid From':'2026-01-01','Valid To':'2027-01-01','Included Billing Items':['Integration Price'],Status:'Active'});
 const packRows=ok(await request('pricing','/pricing/catalog')).packages;assert.ok(packRows.some(r=>r.code==='QA-PACK'&&r.services.some(s=>s.code==='QA-PRICE')));
 await save('packageMedicines',{Code:'QA-PM',Package:'Integration Package',Medicine:'Software Test Medicine','Default Quantity':2,Unit:'Tablet',Status:'Active'});
 assert.ok(ok(await request('pharmacy','/master-catalog')).records.some(r=>r.kind==='packageMedicines'&&r.data.Code==='QA-PM'));pass('Medicine, priced package service and package medicine links persist across workspaces');

 // Workflow regression tests: no production database or clinical patient data.
 const patientMatches=ok(await request('pharmacy','/pharmacy/patients?search='+encodeURIComponent('Integration Patient')));assert.ok(patientMatches.some(p=>p.id===patient.id));
 assert.ok(ok(await request('pharmacy','/pharmacy/patients?search='+patient.id)).some(p=>p.id===patient.id));pass('Pharmacy patient selector finds ID and multi-word names');
 const stock=ok(await request('doctor','/doctor/medicine-stock'));assert.ok(stock.some(m=>m.code==='QA-MED'&&m.availableStock===0));assert.equal((await request('nurse','/doctor/medicine-stock')).status,403);
 const rxState=ok(await request('doctor','/doctor/state'));const rxSet=rxState['prescriptions'];
 const rx={id:'RX-QA-STOCK',patientId:patient.id,encounterId:visit.id,status:'Draft',items:[{id:'ITEM-QA',drug:'Software Test Medicine',dose:'Test only',frequency:'Test only',route:'Oral',duration:'Test only'}]};
 assert.equal((await request('doctor','/doctor/state/prescriptions','PUT',{revision:rxSet.revision,payload:[...rxSet.payload,rx]})).status,409);
 rx.items[0].suggestedToBuy=true;ok(await request('doctor','/doctor/state/prescriptions','PUT',{revision:rxSet.revision,payload:[...rxSet.payload,rx]}));pass('Stock check blocks unavailable prescription unless external purchase is explicit');
 const fileId=randomUUID();const query=new URLSearchParams({id:fileId,patientId:patient.id,encounterId:'PATIENT',name:'QA attachment',originalName:'qa.pdf',mime:'application/pdf',date,category:'Clinical record'});
 const upload=await fetch(base+'/doctor/files?'+query,{method:'POST',headers:{Cookie:cookies.doctor,'Content-Type':'application/octet-stream'},body:Buffer.from('%PDF-1.4\n% Software test fixture')});assert.equal(upload.status,201);
 ok(await request('doctor','/doctor/files/'+fileId,'PATCH',{name:'Updated QA attachment',category:'Report',date,description:'Integration test'}),204);
 assert.ok(ok(await request('doctor','/doctor/files')).some(f=>f.id===fileId&&f.name==='Updated QA attachment'));ok(await request('doctor','/doctor/files/'+fileId,'DELETE'),204);assert.equal((await request('doctor','/doctor/files/'+fileId)).status,404);assert.ok(await prisma.clinicalFile.findUnique({where:{id:fileId}}));pass('Document upload, metadata edit and audited soft deletion');
 assert.equal(ok(await request('front-office','/ip-admissions/'+admission.id+'/settlement')).settled,false);
 assert.equal((await request('front-office','/ip-admissions/'+admission.id+'/discharge','POST',{summary:'QA'})).status,409);
 const billInput={type:'IP',date,patientType:'IP',patientId:patient.id,patientName:'Integration Patient',opIpNumber:admission.id,items:[{name:'Integration service',qty:1,rate:100,discount:0}]};
 const unpaid=ok(await request('billing','/billing/bills','POST',billInput),201);const detail=ok(await request('billing','/billing/bills/'+unpaid.id));
 ok(await request('billing','/billing/bills/'+unpaid.id,'PATCH',{updatedAt:detail.updatedAt,notes:'Revised before payment',items:[{name:'Revised service',qty:1,rate:150,discount:0}]}));assert.equal(ok(await request('front-office','/ip-admissions/'+admission.id+'/settlement')).outstanding,150);
 ok(await request('billing','/billing/bills/'+unpaid.id,'DELETE',{reason:'Integration cancellation'}),204);assert.equal((await request('billing','/billing/bills/'+unpaid.id+'/payments','POST',{amount:150,mode:'Cash'})).status,409);
 const finalBill=ok(await request('billing','/billing/bills','POST',billInput),201);const credit=await prisma.creditBill.create({data:{creditId:'CREDIT-QA',billId:finalBill.id,patientId:patient.id,patientName:'Integration Patient',type:'IP',approved:100,opIpNumber:admission.id}});assert.equal(ok(await request('front-office','/ip-admissions/'+admission.id+'/settlement')).outstanding,100);ok(await request('billing','/billing/credit-bills/'+credit.id+'/settle','POST',{amount:100,mode:'Cash',reference:'QA credit settlement'}));assert.equal(Number((await prisma.bill.findUnique({where:{id:finalBill.id}})).paid),100);assert.equal(await prisma.billPayment.count({where:{billId:finalBill.id}}),1);assert.equal((await request('billing','/billing/credit-bills/'+credit.id+'/settle','POST',{amount:100,mode:'Cash',reference:'duplicate'})).status,409);
 assert.equal((await request('billing','/billing/bills/'+finalBill.id,'DELETE',{reason:'Must fail: paid invoice'})).status,409);
 assert.equal(ok(await request('front-office','/ip-admissions/'+admission.id+'/settlement')).settled,true);
 assert.equal((await request('front-office','/ip-admissions/'+admission.id+'/discharge','POST',{summary:'QA'})).status,409);
 const wardData=await prisma.clinicalDataset.findUnique({where:{kind:'ward-records'}});const wardPayload=wardData?.payload??{rounds:[],progress:[],summaries:[]};wardPayload.summaries.push({admissionId:admission.id,patientId:patient.id,status:'Approved',diagnosis:'Software fixture',treatment:'Software fixture',medication:'Software fixture',followup:'Software fixture',instructions:'Software fixture'});
 await prisma.clinicalDataset.upsert({where:{kind:'ward-records'},create:{kind:'ward-records',revision:1,payload:wardPayload},update:{payload:wardPayload}});
 ok(await request('front-office','/ip-admissions/'+admission.id+'/discharge','POST',{summary:'QA'}),204);pass('Unpaid bills editable/cancellable; discharge requires paid accounts AND doctor approval');

 const policy=await save('roles',{Name:'Read-only front office',Workspace:'front-office',Status:'Active',permissions:{'Patient Registration':['View'],'Appointments & Queue':['View']},reports:[]});
 ok(await request('super-admin','/super-admin/users/'+accounts['front-office'].id+'/permission-role','PUT',{roleId:policy.id}),204);
 assert.equal((await request('front-office','/patients')).status,401);const relog=await request('front-office','/auth/login','POST',{email:accounts['front-office'].email,password,role:'front-office'});ok(relog);cookies['front-office']=relog.headers.get('set-cookie').split(';')[0];ok(await request('front-office','/patients'));assert.equal((await request('front-office','/patients','POST',{})).status,403);pass('Permission role assignment revokes sessions and blocks direct unauthorized writes');
 const restricted=await save('roles',{Name:'Patient reporting only',Workspace:'super-admin',Status:'Active',permissions:{'Reports & Analytics':['View']},reports:['Patient & Registration']});
 const reporter=await prisma.account.create({data:{email:'reporter@cdfc.local',name:'Reporter',role:'super-admin',passwordHash:hash,settings:{permissionRoleId:restricted.id}}});
 const login=await request('reporter','/auth/login','POST',{email:reporter.email,password,role:'super-admin'});ok(login);cookies.reporter=login.headers.get('set-cookie').split(';')[0];
 ok(await request('reporter','/super-admin/datasets/patients?scope=reports&category=Patient%20%26%20Registration'));
 assert.equal((await request('reporter','/super-admin/datasets/bills?scope=reports&category=Patient%20%26%20Registration')).status,403);
 assert.equal((await request('reporter','/super-admin/datasets/bills?scope=patients')).status,403);
 assert.equal((await request('reporter','/super-admin/export-authorize','POST',{action:'Export',category:'Patient & Registration'})).status,403);pass('Report category, view scope, export and direct-URL bypass checks');
 const delegated=await save('roles',{Name:'Restricted user administrator',Workspace:'super-admin',Status:'Active',permissions:{'User Management':['View','Edit','Create','Deactivate'],'Roles & Permissions':['View','Create','Edit'],'Dashboard':['View']},reports:[]});
 const manager=await prisma.account.create({data:{email:'manager@cdfc.local',name:'Restricted Manager',role:'super-admin',passwordHash:hash,settings:{permissionRoleId:delegated.id}}});const ml=await request('manager','/auth/login','POST',{email:manager.email,password,role:'super-admin'});ok(ml);cookies.manager=ml.headers.get('set-cookie').split(';')[0];
 assert.equal((await request('manager','/super-admin/records','POST',{id:randomUUID(),kind:'roles',data:{Name:'Escalation',Workspace:'super-admin',Status:'Active',permissions:{'Reports & Analytics':['Export']},reports:[]}})).status,403);
 assert.equal((await request('manager','/super-admin/users/'+accounts['super-admin'].id+'/action','POST',{action:'lock'})).status,403);
 assert.equal((await request('manager','/super-admin/users/'+accounts.doctor.id+'/permission-role','PUT',{roleId:''})).status,403);pass('Restricted administrators cannot delegate extra grants, reset privileged targets or remove policy restrictions');
 returnResult();
 function returnResult(){console.log(JSON.stringify({passed:true,checks:checks.length,roles:roles.length}));}
}finally{server.closeAllConnections();await new Promise(r=>server.close(r));await prisma.$disconnect()}
