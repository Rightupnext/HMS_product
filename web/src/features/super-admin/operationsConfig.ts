export type Row=Record<string,any> & {id:string};
export type View={key:string;title:string;source:string;columns:string[];where?:(r:Row)=>boolean;note?:string};
export const patientTabs=[['overview','Overview'],['visits','OP Visits'],['admissions','IP Admissions'],['consultations','Clinical History'],['prescriptions','Prescriptions'],['investigations','Investigations & Reports'],['bills','Billing & Payments'],['appointments','Appointments']];
const view=(key:string,title:string,source:string,columns:string[],where?:View['where']):View=>({key,title,source,columns,where});
export const sections:Record<string,View[]>={
 patients:[view('patients','Patient List','patients',['patientNo','name','age','gender','mobile','bloodGroup','registrationType','date'])],
 appointments:[view('appointments','Appointment List','appointments',['reference','patientName','doctorName','date','status']),view('registrations','Registration List','patients',['patientNo','name','mobile','registrationType','date']),view('queue','Queue Management','visits',['reference','patientName','tokenNo','doctorName','date','status']),view('history','Activity & History','audit',['reference','action','actorId','date']),view('op','OP Registration','visits',['reference','patientName','doctorName','date','status']),view('ip','IP Admissions','admissions',['reference','patientName','doctorName','bedCode','date','status'])],
 clinical:[view('consultations','Consultation Management','consultations',['reference','patientName','patientId','date','status']),view('diagnoses','Diagnosis Records','consultations',['reference','patientName','diagnosis','date','status'],r=>Boolean(r.diagnosis)),view('prescriptions','Prescription Management','prescriptions',['reference','patientName','patientId','doctorName','date','status']),view('investigations','Investigations','investigations',['reference','patientName','investigation','priority','date','status']),view('nursing','Nursing & Vitals','nursing',['reference','patientId','kind','recordedName','date','status']),view('inpatient','Inpatient Clinical','wardClinical',['reference','patientId','admissionId','section','date','status']),view('approvals','Clinical Approvals','approvals',['reference','patientId','kind','sourceId','date','status'])],
 ward:[view('wards','Ward Overview','wards',['reference','name','type','roomsCount','bedsCount']),view('beds','Bed Management','beds',['reference','wardName','roomCode','status','admissionNo']),view('admissions','IP Admissions','admissions',['reference','patientName','doctorName','bedCode','date','status']),view('transfers','Patient Transfers','transfers',['reference','patientName','fromBedCode','toBedCode','date']),view('discharges','Discharge Management','admissions',['reference','patientName','dischargedAt','dischargeSummary','status'],r=>r.status==='DISCHARGED'||Boolean(r.dischargeSummary)),view('activity','Ward Activity','nursing',['reference','patientId','encounterNo','kind','recordedName','date'])],
};
export const reportViews:(View & {category:string;number:number})[]=[
 ['Patient & Registration','Patient List','patients',['patientNo','name','age','gender','mobile','date']],
 ['Patient & Registration','Visit List','visits',['reference','patientName','doctorName','date','status']],
 ['Patient & Registration','Referral Report','patients',['patientNo','name','referralType','referralName','date']],
 ['Patient & Registration','Follow-Up Due Report','followups',['reference','patientName','doctorName','dueDate','status']],
 ['Patient & Registration','Appointment Report','appointments',['reference','patientName','doctorName','date','status']],
 ['Ward & Inpatient','Admission Report','admissions',['reference','patientName','bedCode','date','status']],
 ['Ward & Inpatient','Discharge Report','admissions',['reference','patientName','dischargedAt','dischargeSummary','status']],
 ['Ward & Inpatient','Bed Occupancy Report','beds',['reference','wardName','roomCode','status','admissionNo']],
 ['Clinical & Laboratory','Vitals Register','nursing',['reference','patientId','encounterNo','kind','date']],
 ['Clinical & Laboratory','Diagnosis Report','consultations',['reference','patientName','diagnosis','date','status']],
 ['Clinical & Laboratory','Prescription Report','prescriptions',['reference','patientId','doctorName','date','status']],
 ['Clinical & Laboratory','Investigation Register','investigations',['reference','patientName','investigation','doctorName','date','status']],
 ['Pharmacy & Inventory','Pharmacy Stock Statement','pharmacyStock',['reference','name','batch','quantity','expiry','status']],
 ['Pharmacy & Inventory','Pharmacy Sales Report','pharmacySales',['reference','patientName','totalPaise','date','status']],
 ['Pharmacy & Inventory','Stock Ageing','pharmacyStock',['reference','name','batch','receivedAt','expiry','quantity']],
 ['Pharmacy & Inventory','Stock Expiry','pharmacyStock',['reference','name','batch','expiry','quantity','status']],
 ['Pharmacy & Inventory','Reorder Level','pharmacyStock',['reference','name','batch','quantity','reorderLevel','status']],
 ['Purchase & Central Store','Purchase Register','pharmacyPurchases',['reference','supplierName','scope','totalPaise','date','status']],
 ['Purchase & Central Store','GRN Report','grn',['reference','purchaseId','scope','confirmedAt','date','status']],
 ['Purchase & Central Store','PO Pending Report','pharmacyPurchases',['reference','supplierName','scope','totalPaise','date','status']],
 ['Purchase & Central Store','Issue / Return Report','movements',['reference','movement','scope','medicineId','quantity','date']],
 ['Purchase & Central Store','Central Store Report','store',['reference','name','batchNo','availableQty','location','expiryDate']],
 ['Billing & Finance','Billing Register','bills',['reference','patientName','gross','discount','net','paid','date','status']],
 ['Billing & Finance','Collection Register','payments',['reference','patientName','amount','paymentMode','date']],
 ['Billing & Finance','Doctor Revenue Report','fees',['reference','doctorName','item','amount','earnedAmount','date']],
 ['Billing & Finance','Day-End Reconciliation','dayClose',['reference','totalGross','totalRefunds','netCollection','cashCollection','digitalCollection','date']],
 ['Operation Theatre','Surgery Report','ot',['reference','patientName','procedure','surgeon','theatre','date','status']],
 ['Operation Theatre','OT Report','ot',['reference','patientName','procedure','theatre','stage','date','status']],
 ['Administration','User Activity Audit','audit',['reference','action','actorId','kind','date']],
 ['Administration','Department Performance Reports','visits',['departmentName','records','completed','waiting']],
 ['Administration','Management Summary Reports','summary',['name','records','scope']],
].map((x,i)=>({...view(String(i+4),x[1] as string,x[2] as string,x[3] as string[]),category:x[0] as string,number:i+4}));
export const labels:Record<string,string>={patientNo:'Patient ID',patientId:'Patient ID',reference:'Record',name:'Name',patientName:'Patient',age:'Age',gender:'Gender',mobile:'Mobile',bloodGroup:'Blood group',registrationType:'Registration type',date:'Recorded date',doctorName:'Doctor',bedCode:'Bed',fromBedCode:'Previous bed',toBedCode:'New bed',tokenNo:'Token',status:'Status',roomsCount:'Rooms',bedsCount:'Beds',wardName:'Ward',roomCode:'Room',admissionNo:'Admission',totalPaise:'Total (₹)',earnedAmount:'Doctor earnings (₹)',net:'Net (₹)',paid:'Paid (₹)',gross:'Gross (₹)',discount:'Discount (₹)',amount:'Amount (₹)',availableQty:'Available quantity',reorderLevel:'Reorder level',receivedAt:'Receipt date',scope:'Source scope'};
export function label(key:string){return labels[key]??key.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,s=>s.toUpperCase())}
export function normalize(source:string,row:Row):Row{
 const p=row.patient&&typeof row.patient==='object'?row.patient:row.admission?.patient??{};const d=row.data&&typeof row.data==='object'&&!Array.isArray(row.data)?row.data:{};
 const name=row.name??[row.firstName,row.lastName].filter(Boolean).join(' ');
 const doctor=row.doctor??row.consultant??row.earnedDoctor;
 const result:Row={...d,...row,id:String(row.id??row.patientNo??row.code),reference:row.visitNo??row.appointmentNo??row.admissionNo??row.number??row.billNo??row.receiptNo??row.refundNo??row.code??row.id,
  supplierName:row.supplier?.name??row.supplierName??'',name:name||row.medicine?.name||row.item?.name||'',patientName:row.patientName??(typeof row.patient==='string'?row.patient:null)??p.name??[p.firstName,p.lastName].filter(Boolean).join(' '),patientId:p.patientNo??row.patientNo??row.patientId??row.bill?.patientId??row.admission?.patientId,
  age:row.ageYears??row.age,doctorName:(typeof doctor==='object'?doctor?.name:doctor)??row.doctorName??row.orderedName??'',
  date:row.date??row.visitDate??row.slotAt??row.admittedAt??row.transferredAt??row.requestedAt??row.paymentDate??row.billDate??row.closeDate??row.createdAt??row.updatedAt??'',
  departmentName:row.department?.name??row.departmentName??'Not assigned',bedCode:row.bed?.code??row.bedCode,wardName:row.room?.ward?.name??row.bed?.room?.ward?.name,roomCode:row.room?.code,fromBedCode:row.fromBed?.code,toBedCode:row.toBed?.code,
  diagnosis:row.notes?.diagnosis??row.clinical?.assessment??row.diagnosis??'',status:row.status??(row.approved?'Approved':row.active===false?'Inactive':'Not recorded')};
 if(source==='beds'){result.status=row.isActive===false?'Inactive':row.admissions?.length?'Occupied':'Available';result.admissionNo=row.admissions?.[0]?.admissionNo}
 if(source==='wards'){result.roomsCount=row.rooms?.length??0;result.bedsCount=row.rooms?.reduce((n:number,r:any)=>n+(r.beds?.length??0),0)??0}
 if(source==='pharmacyStock'){result.reorderLevel=row.medicine?.data?.reorderLevel;result.status=row.expiry&&row.expiry.slice(0,10)<new Date().toISOString().slice(0,10)?'Expired':row.quantity>0?'In stock':'Out of stock'}
 if(source==='audit'){result.action=d.action??row.action;result.reference=d.subject??row.id;result.actorId=d.actor??row.actorId}
 return result;
}
export function display(value:unknown,key=''):string{
 if(value===undefined||value===null||value==='')return 'Not recorded';
 if(key==='totalPaise')return (Number(value)/100).toLocaleString('en-IN',{minimumFractionDigits:2});
 if(typeof value==='object')return Array.isArray(value)?value.map(v=>display(v)).join(' · '):Object.entries(value as object).map(([k,v])=>`${label(k)}: ${display(v)}`).join(' · ');
 if(typeof value==='boolean')return value?'Yes':'No';
 return String(value);
}
export function patientMatches(r:Row,patient:Row){return [patient.id,patient.patientNo].filter(Boolean).includes(r.patientId)||r.patient?.id===patient.id}
export function filterRows(rows:Row[],q:{search:string;status:string;from:string;to:string}){return rows.filter(r=>(q.status==='All'||r.status===q.status)&&(!q.from||String(r.date).slice(0,10)>=q.from)&&(!q.to||String(r.date).slice(0,10)<=q.to)&&(!q.search||JSON.stringify(r).toLowerCase().includes(q.search.trim().toLowerCase()))).sort((a,b)=>String(b.date).localeCompare(String(a.date)))}
export function csv(rows:Row[],columns:string[]){const cell=(v:string)=>'"'+(/^[=+\-@\t\r]/.test(v)?"'"+v:v).replaceAll('"','""')+'"';return '\uFEFF'+[columns.map(label),...rows.map(r=>columns.map(k=>display(r[k],k)))].map(r=>r.map(cell).join(',')).join('\r\n')}

