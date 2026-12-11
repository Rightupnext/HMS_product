// Populate only this local demonstration installation through the normal, audited APIs.
// Existing catalog records are preserved. Run after local-runtime.mjs start.
const base='http://127.0.0.1:4000/api';
const email=process.env.HMS_DEMO_EMAIL??'demo@cdfc';
const password=process.env.HMS_DEMO_PASSWORD??'demo';
async function session(role){
  const response=await fetch(base+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,role})});
  if(!response.ok)throw Error(`${role} sign-in failed (${response.status}).`);
  const cookie=response.headers.get('set-cookie')?.split(';')[0];if(!cookie)throw Error('Session cookie missing.');return cookie;
}
async function call(cookie,path,method='GET',body){
  const response=await fetch(base+path,{method,headers:{Cookie:cookie,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
  const result=await response.json().catch(()=>null);
  if(!response.ok)throw Error(`${method} ${path}: ${response.status} ${JSON.stringify(result)}`);
  return result;
}
const priceInputs=[
  ['DEMO-CON-001','General consultation','consultation','Outpatient','General Medicine','Service',50000],
  ['DEMO-CON-002','Follow-up consultation','consultation','Follow-up','General Medicine','Service',30000],
  ['DEMO-INV-001','Complete blood count (CBC)','investigation','Laboratory','Laboratory','Test',45000],
  ['DEMO-INV-002','HbA1c','investigation','Laboratory','Laboratory','Test',65000],
  ['DEMO-PRO-001','Wound dressing','procedure','Outpatient','General Medicine','Service',80000],
  ['DEMO-SUR-001','Minor procedure','surgery','Day care','Surgery','Service',250000],
  ['DEMO-ROOM-001','Standard ward bed','room','Inpatient','Inpatient','Day',180000],
  ['DEMO-MED-001','Paracetamol 500 mg','medicine','Pharmacy','Pharmacy','Tablet',1200],
];
async function main(){
  const pricing=await session('pricing');
  let catalog=await call(pricing,'/pricing/catalog');
  for(const [code,name,category,serviceType,department,unit,amountPaise] of priceInputs){
    if(catalog.prices.some(record=>record.code===code))continue;
    await call(pricing,'/pricing/prices','POST',{code,name,category,serviceType,department,specialty:'',unit,amountPaise,effectiveFrom:'2026-01-01',effectiveTo:'2027-12-31',status:'Active'});
  }
  catalog=await call(pricing,'/pricing/catalog');
  if(!catalog.packages.some(record=>record.code==='DEMO-PKG-001')){
    const serviceIds=['DEMO-CON-001','DEMO-INV-001','DEMO-INV-002'].map(code=>catalog.prices.find(record=>record.code===code)?.id);
    if(serviceIds.every(Boolean))await call(pricing,'/pricing/packages','POST',{code:'DEMO-PKG-001',name:'Basic health check',serviceIds,pricePaise:140000,validFrom:'2026-01-01',validTo:'2027-12-31',status:'Active'});
  }
  if(!catalog.discounts.some(record=>record.code==='DEMO-DISC-001'))await call(pricing,'/pricing/discounts','POST',{code:'DEMO-DISC-001',name:'Senior consultation discount',category:'consultation',percentage:10,validFrom:'2026-01-01',validTo:'2027-12-31',status:'Active'});
  const laboratory=await session('laboratory');
  const lab=await call(laboratory,'/laboratory/catalog');
  let request=lab.requests.find(record=>record.testId==='DEMO-CBC-001');
  if(!request)request=await call(laboratory,'/laboratory/requests','POST',{patientId:'PT-1024',encounterId:'OP2026100301',testId:'DEMO-CBC-001',investigation:'Complete Blood Count',sample:'Blood',doctor:'Dr User',source:'DOCTOR',documentDate:'2026-10-23',testDate:'2026-10-23',testTime:'09:30',indication:'Illustrative screening request',notes:'Demo record for design review',priority:'Routine'});
  if(request.status==='Requested')request=await call(laboratory,`/laboratory/requests/${request.id}/collect`,'POST',{revision:request.revision});
  if(request.status==='Collected'&&!lab.reports.some(report=>report.requestId===request.id)){
    const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    await call(laboratory,`/laboratory/requests/${request.id}/results`,'POST',{requestRevision:request.revision,date:today,values:[{parameter:'Hemoglobin',value:'13.2',unit:'g/dL',reference:'11.5–15.5'},{parameter:'WBC',value:'7.4',unit:'×10⁹/L',reference:'4.0–11.0'},{parameter:'Platelets',value:'250',unit:'×10⁹/L',reference:'150–450'}],remark:'Illustrative result; doctor review required',notes:'Demo record for design review',resultChecked:false});
  }
  const finalPricing=await call(pricing,'/pricing/catalog'),finalLab=await call(laboratory,'/laboratory/catalog');
  console.log(JSON.stringify({pricing:{prices:finalPricing.prices.length,packages:finalPricing.packages.length,discounts:finalPricing.discounts.length},laboratory:{requests:finalLab.requests.length,reports:finalLab.reports.length}},null,2));
}
main().catch(error=>{console.error(error.message);process.exitCode=1});
