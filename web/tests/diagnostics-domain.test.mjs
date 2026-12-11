import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import test from 'node:test';

// Exercise the production TypeScript with the existing compiler; no test package is required.
const require = createRequire(import.meta.url);
const ts = require('typescript');
const root = new URL('../src/features/laboratory/', import.meta.url);
const storage = new Map();
const localStorage = { getItem:key=>storage.get(key)??null, setItem:(key,value)=>storage.set(key,value) };
function load(name) {
  const filename = fileURLToPath(new URL(name,root));
  const source = ts.transpileModule(readFileSync(filename,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
  const exports = {};
  vm.runInNewContext(source,{exports,Blob,Date,URL,setTimeout,localStorage,require:specifier=>{
    if(specifier==='./laboratoryRecords')return load('laboratoryRecords.ts');
    if(specifier==='../doctor-backend/store')return {clinicalRead:(_key,fallback)=>fallback,clinicalWrite:()=>{}};
    if(specifier==='../../shared/api/dataSource')return {serverMode:false};
    throw new Error(`Unexpected import: ${specifier}`);
  }},{filename});
  return exports;
}
const data = load('diagnosticsData.ts');
const reports = load('laboratoryRecords.ts');
const draft = ()=>data.initialDiagnostics().reports.find(r=>r.id==='RPT-1001');

test('a report cannot skip verification and approval',()=>{
  assert.throws(()=>data.transitionReport(draft(),'approve','Approver'),/current workflow stage/);
  const submitted=data.transitionReport(draft(),'submit','Technician');
  assert.throws(()=>data.transitionReport(submitted,'verify','Verifier','',data.REVIEW_CHECKS.slice(1)),/every review check/);
  assert.throws(()=>data.transitionReport(submitted,'approve','Approver'),/current workflow stage/);
});
test('complete review records actors and releases exactly once',()=>{
  const submitted=data.transitionReport(draft(),'submit','Technician');
  const verified=data.transitionReport(submitted,'verify','Verifier','Checked source values',data.REVIEW_CHECKS);
  const released=data.transitionReport(verified,'approve','Approver','Approved');
  assert.equal(released.status,'Released');assert.equal(released.verifiedBy,'Verifier');assert.equal(released.approvedBy,'Approver');
  assert.ok(released.releasedAt);assert.equal(released.audit.at(-1).action,'Approved and released');
  assert.throws(()=>data.transitionReport(released,'approve','Approver'),/current workflow stage/);
  assert.equal(draft().status,'Draft');
});
test('returning for correction requires remarks and clears verification',()=>{
  const verified=data.transitionReport(data.transitionReport(draft(),'submit','Technician'),'verify','Verifier','',data.REVIEW_CHECKS);
  assert.throws(()=>data.transitionReport(verified,'correct','Approver','  '),/correction instructions/);
  const returned=data.transitionReport(verified,'correct','Approver','Confirm the source unit');
  assert.equal(returned.status,'Correction required');assert.equal(returned.reviewChecks.length,0);assert.equal(returned.verifiedBy,undefined);
  assert.equal(returned.reviewRemarks,'Confirm the source unit');
});
test('empty results cannot be submitted',()=>{
  assert.throws(()=>data.transitionReport({...draft(),values:[]},'submit','Technician'),/Complete the result values/);
  assert.throws(()=>data.transitionReport({...draft(),values:[{parameter:'Hemoglobin',value:' ',unit:'g/dL',reference:''}]},'submit','Technician'),/Complete the result values/);
});
test('historical comparisons exclude other patients, other tests and unreleased reports',()=>{
  const store=data.initialDiagnostics();const current=store.reports.find(r=>r.id==='RPT-1001');
  store.requests.push({...store.requests.find(r=>r.id==='LAB-0991'),id:'OTHER',patientId:'OTHER-PATIENT'});
  store.reports.push({...store.reports.find(r=>r.id==='RPT-0991'),id:'OTHER-REPORT',requestId:'OTHER'});
  store.reports.push({...current,id:'UNRELEASED',date:'2026-10-20'});
  assert.equal(JSON.stringify(data.previousReports(store,current).map(r=>r.id)),JSON.stringify(['RPT-0991']));
});
test('browser persistence round-trips the report data and tolerates corrupt storage',()=>{
  const store=data.initialDiagnostics();data.writeDiagnostics(store);
  assert.equal(JSON.stringify(data.readDiagnostics()),JSON.stringify(store));
  storage.set(data.STORAGE_KEY,'invalid json');assert.equal(data.readDiagnostics().version,1);
  storage.set(data.STORAGE_KEY,JSON.stringify({version:1,requests:[],reports:[{id:'broken'}]}));assert.equal(data.readDiagnostics().reports.length,3);
});
test('final print and PDF actions reject drafts',()=>{
  const request=data.initialDiagnostics().requests.find(r=>r.id==='LAB-1001');
  assert.throws(()=>data.downloadDiagnosticPDF(draft(),request),/Only released reports/);
  assert.throws(()=>data.printDiagnosticReport(draft(),request),/Only released reports/);
});
test('PDF export preserves report identity, values and demonstration marking',async()=>{
  const report=draft();
  const blob=reports.reportPDF({id:report.id,patientId:'PAT-1001',testId:'CBC',date:report.date,sample:true,values:report.values.map(v=>({test:v.parameter,value:v.value,unit:v.unit,reference:v.reference,flag:''}))},'Arun Kumar','Approved by Sample Approver');
  assert.equal(blob.type,'application/pdf');const pdf=await blob.text();
  assert.ok(pdf.startsWith('%PDF-1.4'));assert.ok(pdf.includes('RPT-1001'));assert.ok(pdf.includes('245,000'));assert.ok(pdf.includes('DEMONSTRATION RECORD'));assert.ok(pdf.includes('%%EOF'));
});
