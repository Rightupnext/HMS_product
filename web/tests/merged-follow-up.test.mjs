import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const state={};
const fixtures=[{patientId:'PT-1024',due:'2026-10-30',last:'2026-10-20'},{patientId:'PT-1027',due:'2026-10-31',last:'2026-10-20'},{patientId:'PT-1028',due:'2026-11-02',last:'2026-10-20'}];
const scheduled=new Map();
const imports={
 '../treatment-followup/followupRecords':{followupDue:fixtures},
 '../../shared/data/data':{initialVisits:fixtures.map(f=>({patientId:f.patientId,date:f.last,number:'ENC-'+f.patientId}))},
 '../patients/patientRecords':{directoryPatients:fixtures.map(f=>({id:f.patientId,name:'Patient '+f.patientId,mobile:'9000000000'}))},
 '../../shared/lib/storage':{todayIso:()=> '2026-10-31',overrideStore:()=>({all:()=>state,patch:(id,p)=>state[id]={...state[id],...p}})},
 '../appointments/local':{scheduledFollowUps:()=>scheduled},
};
const exports={};
vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../src/features/follow-up/local.ts',import.meta.url),'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText,{exports,require:k=>{if(!(k in imports))throw Error(k);return imports[k]},Date,Map,Error});
const api=exports.localFollowUps;
assert.equal(api.list().items.length,3);
assert.equal(api.list({status:'Overdue'}).items.length,1);
assert.equal(api.list({status:'Due Today'}).stats.dueToday,1);
assert.equal(api.list({search:'missing'}).items.length,0);
const row=api.list().items[0];
assert.equal(api.addNote(row.id,'Patient requested a call','Front Office').notes[0].text,'Patient requested a call');
assert.equal(api.setOutreach(row.id,'Not Reachable').outreachStatus,'Not Reachable');
assert.equal(api.saveReminder(row.id,{channel:'SMS',message:'Review appointment',status:'Draft Approved'},'Front Office').reminderStatus,'Draft Approved');
assert.equal(api.saveReminder(row.id,{channel:'Voice Call',message:'Call completed',status:'Sent'},'Front Office').notes.length,1);
assert.throws(()=>api.saveTask(row.id,{assignedTo:'Unknown',dueDate:'2026-11-01',priority:'High',status:'Open'},'Front Office'));
assert.equal(api.saveTask(row.id,{assignedTo:'Front Office Desk',dueDate:'2026-11-01',priority:'High',status:'Open'},'Front Office').taskStatus,'Open');
scheduled.set(row.id,{id:'APT-1',slot:'2026-11-01T10:30'});
assert.equal(api.get(row.id).status,'Scheduled');
assert.equal(api.get(row.id).appointmentId,'APT-1');
assert.throws(()=>api.get('missing'));
const nurseFiles=['NurseWorkspace','MedicationAdministration','NotesCare','OrdersTasks','ShiftHandover','WardManagement'];
for(const name of nurseFiles){const source=readFileSync(new URL('../src/features/nursing/'+name+'.tsx',import.meta.url),'utf8');assert.doesNotMatch(source,/0[1-9]\.\d{2}[a-z]? \/ /,name)}
console.log('PASS: follow-up filters, notes, outreach, reminder drafts, task assignment, appointment linkage and screen-number removal.');
