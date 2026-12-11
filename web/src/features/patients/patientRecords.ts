import {serverMode} from '../../shared/api/dataSource';
import {api,API_BASE_URL} from '../../shared/api/http';
export type PatientRoute='list'|'register'|'quick'|'edit'|'visits'|'profile'|'history'|'consultations'|'timeline'|'documents'|'consultation'|'records'|'uploaded'|'preview'|'upload-error'|'download-ready'|'timeline-record';
export type DirectoryPatient={id:string;name:string;age:number;sex:string;lastVisit:string;type:'Outpatient'|'Inpatient';mobile:string;admission?:{id:string;date:string;location:string};bloodGroup?:string;registered?:string};
export type ConsultationRecord={id:string;patientId:string;date:string;type:string;status:'Active'|'Finalised'|'Draft';encounterId?:string;information:string};
export type TimelineEvent={id:string;patientId:string;date:string;kind:'Visits'|'Investigations'|'Prescriptions'|'Treatment';title:string;description:string;consultationId?:string;documentId?:string};
export type PatientDocument={id:string;patientId:string;name:string;category:string;date:string;description:string;uploadedBy:string;uploadedAt:string;mime:string;size:number;sample?:'lab'|'prescription'|'referral';blob?:Blob};
export const directoryPatients:DirectoryPatient[]=[
 {id:'PT-1024',name:'Rashiga',age:34,sex:'Female',lastVisit:'2026-10-22',type:'Outpatient',mobile:'•••• 4621',registered:'2026-03-14'},
 {id:'PT-1035',name:'Arjun Kumar',age:44,sex:'Male',lastVisit:'2026-10-22',type:'Outpatient',mobile:'•••• 5832',registered:'2026-05-02'},
 {id:'PT-1026',name:'Meera Shah',age:29,sex:'Female',lastVisit:'2026-10-21',type:'Outpatient',mobile:'•••• 9148',registered:'2026-06-19'},
 {id:'PT-1027',name:'Ravi Menon',age:58,sex:'Male',lastVisit:'2026-10-20',type:'Outpatient',mobile:'•••• 5728',registered:'2025-11-08'},
 {id:'PT-1028',name:'Sara Ali',age:41,sex:'Female',lastVisit:'2026-10-19',type:'Outpatient',mobile:'•••• 2814',registered:'2026-08-23'},
 {id:'PT-1008',name:'John Thomas',age:62,sex:'Male',lastVisit:'2026-10-20',type:'Inpatient',mobile:'',admission:{id:'IP-2026-0085',date:'2026-10-20',location:'Ward A · Bed 12'},registered:'2025-07-30'},
 {id:'PT-DEMO-0310',name:'Lakshmi Rao',age:54,sex:'Female',lastVisit:'2026-10-21',type:'Inpatient',mobile:'',admission:{id:'IP-310',date:'2026-10-21',location:'Ward A · Bed 15'},registered:'2026-10-21'},
 {id:'PT-DEMO-0311',name:'Vikram Das',age:45,sex:'Male',lastVisit:'2026-10-21',type:'Inpatient',mobile:'',admission:{id:'IP-311',date:'2026-10-21',location:'Ward B · Bed 03'},registered:'2026-10-21'},
 {id:'PT-DEMO-0314',name:'Anita Shah',age:38,sex:'Female',lastVisit:'2026-10-22',type:'Inpatient',mobile:'',admission:{id:'IP-314',date:'2026-10-22',location:'Ward B · Bed 06'},registered:'2026-10-22'}
];
try{const cached=new URLSearchParams(location.search).get('review')==='1'?[]:JSON.parse(localStorage.getItem('prems.v2.front-patient-cache')||'[]');if(Array.isArray(cached))for(const p of cached){if(!p?.id||!p?.name)continue;const existing=directoryPatients.find(x=>x.id===p.id);if(existing)Object.assign(existing,p);else directoryPatients.push(p)}}catch{}
export const consultationRecords:ConsultationRecord[]=[
 {id:'ENC-2026-1042',patientId:'PT-1024',date:'2026-10-22',type:'Follow-up',status:'Active',encounterId:'ENC-2026-1042',information:'Current encounter. Open the shared case sheet to review clinical documentation.'},
 {id:'CON-1982',patientId:'PT-1024',date:'2026-10-08',type:'Consultation',status:'Finalised',information:'A previous consultation record is available. Detailed historical clinical notes were not supplied in these wireframes.'},
 {id:'CON-1740',patientId:'PT-1024',date:'2026-09-10',type:'Follow-up',status:'Finalised',information:'A historical follow-up record is available. No additional clinical details are documented in this preview.'},
 {id:'CON-1623',patientId:'PT-1024',date:'2026-08-12',type:'Consultation',status:'Finalised',information:'A historical consultation record is available. No additional clinical details are documented in this preview.'}
];
export const initialEvents:TimelineEvent[]=[
 {id:'EV-101',patientId:'PT-1024',date:'2026-10-22',kind:'Visits',title:'Follow-up consultation · ENC-2026-1042',description:'Current visit · In progress',consultationId:'ENC-2026-1042'},
 {id:'EV-102',patientId:'PT-1024',date:'2026-10-22',kind:'Investigations',title:'Investigation request · INV-2031',description:'CBC requested · Awaiting collection'},
 {id:'EV-103',patientId:'PT-1024',date:'2026-10-08',kind:'Prescriptions',title:'Prescription · RX-0981',description:'Finalised prescription linked to a previous visit'},
 {id:'EV-104',patientId:'PT-1024',date:'2026-10-08',kind:'Visits',title:'Consultation · CON-1982',description:'Previous consultation · Finalised',consultationId:'CON-1982'},
 {id:'EV-105',patientId:'PT-1024',date:'2026-09-10',kind:'Investigations',title:'Investigation results',description:'Historical report reviewed by doctor'}
];
export const sampleDocuments:PatientDocument[]=[
 {id:'DOC-LAB-1',patientId:'PT-1024',name:'Lab-report-Oct.pdf',category:'Investigation report',date:'2026-10-22',description:'Complete blood count report',uploadedBy:'Dr User',uploadedAt:'2026-10-22T04:00:00Z',mime:'application/pdf',size:0,sample:'lab'},
 {id:'DOC-RX-1',patientId:'PT-1024',name:'Previous-records.pdf',category:'Clinical record',date:'2026-10-08',description:'Previous clinical record attachment',uploadedBy:'Dr User',uploadedAt:'2026-10-08T04:00:00Z',mime:'application/pdf',size:0,sample:'prescription'},
 {id:'DOC-REF-1',patientId:'PT-1024',name:'Referral-letter.pdf',category:'Referral letter',date:'2026-09-10',description:'Patient referral attachment',uploadedBy:'Dr User',uploadedAt:'2026-09-10T04:00:00Z',mime:'application/pdf',size:0,sample:'referral'}
];
function openDocumentDB():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const request=indexedDB.open('prems-patient-documents',1);request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('documents'))request.result.createObjectStore('documents',{keyPath:'id'})};request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)})}
export async function readPatientDocuments():Promise<PatientDocument[]>{if(serverMode){const files=await api.get<any[]>('/doctor/files');return Promise.all(files.map(async f=>{const response=await fetch(API_BASE_URL+'/doctor/files/'+encodeURIComponent(f.id),{credentials:'include'});if(!response.ok)throw Error('Document could not be downloaded.');const blob=await response.blob();return{id:f.id,patientId:f.patientNo,name:f.name,category:f.metadata?.category??'Attachment',date:f.metadata?.date??f.addedAt.slice(0,10),description:f.metadata?.description??'',uploadedBy:'Doctor',uploadedAt:f.addedAt,mime:f.mime,size:blob.size,blob}}))}const db=await openDocumentDB();return new Promise((resolve,reject)=>{const tx=db.transaction('documents','readonly');const request=tx.objectStore('documents').getAll();request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);tx.oncomplete=()=>db.close()})}
export async function savePatientDocument(doc:PatientDocument):Promise<void>{if(serverMode){if(!doc.blob)throw Error('Choose a document file.');const q=new URLSearchParams({id:doc.id,patientId:doc.patientId,encounterId:'PATIENT',name:doc.name,originalName:doc.name,mime:doc.mime,category:doc.category,date:doc.date,description:doc.description});const r=await fetch(API_BASE_URL+'/doctor/files?'+q,{method:'POST',credentials:'include',headers:{'Content-Type':'application/octet-stream'},body:doc.blob});if(!r.ok)throw Error((await r.json()).message??'Document could not be saved.');return}const db=await openDocumentDB();return new Promise((resolve,reject)=>{const tx=db.transaction('documents','readwrite');tx.objectStore('documents').put(doc);tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>{db.close();reject(tx.error)};tx.onabort=()=>reject(tx.error)})}
export async function validateDocument(file:File):Promise<string|null>{
 if(file.size===0)return 'The selected file is empty. Choose a PDF, JPG or PNG file.';
 if(file.size>10*1024*1024)return 'The selected file is larger than 10 MB. Choose a smaller file.';
 const ext=file.name.toLowerCase().split('.').pop();const types:Record<string,string>={pdf:'application/pdf',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png'};
 if(!ext||!types[ext]||(file.type&&file.type!==types[ext]))return 'Unsupported file type. Choose a PDF, JPG or PNG file.';
 const b=new Uint8Array(await file.slice(0,12).arrayBuffer());const valid=ext==='pdf'?b[0]===37&&b[1]===80&&b[2]===68&&b[3]===70&&b[4]===45:ext==='png'?b[0]===137&&b[1]===80&&b[2]===78&&b[3]===71&&b[4]===13&&b[5]===10&&b[6]===26&&b[7]===10:b[0]===255&&b[1]===216&&b[2]===255;
 return valid?null:'The file contents do not match its type. Choose a valid PDF, JPG or PNG file.';
}
export function samplePDF(doc:PatientDocument,patientName:string):Blob{
 const lines=["Dr. Prem's Foot Care Hospital",doc.sample==='lab'?'Laboratory report':doc.category,`Patient: ${patientName} - ${doc.patientId}`,`Document: ${doc.name}`,`Document date: ${doc.date}`,...(doc.sample==='lab'?['Demonstration complete blood count report','Test                 Result        Unit         Reference','Haemoglobin          13.2          g/dL         12.0 - 15.0','WBC                  7.4           x10^9/L      4.0 - 11.0','Platelets            250           x10^9/L      150 - 450','Review report-specific reference ranges.']:['This is an illustrative attachment for the frontend preview.','Clinical details were not supplied in the reference wireframes.']), 'Demonstration record - not a real patient report.'];
 const escape=(s:string)=>s.replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');
 const stream='BT /F1 11 Tf 50 780 Td 18 TL '+lines.map((l,i)=>(i?'T* ':'')+'('+escape(l)+') Tj').join('\n')+' ET';
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`];
 let pdf='%PDF-1.4\n';const offsets=[0];objects.forEach((o,i)=>{offsets.push(pdf.length);pdf+=`${i+1} 0 obj\n${o}\nendobj\n`});const xref=pdf.length;pdf+='xref\n0 6\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
 return new Blob([pdf],{type:'application/pdf'});
}

export async function updatePatientDocument(doc:PatientDocument):Promise<void>{if(serverMode){await api.patch('/doctor/files/'+encodeURIComponent(doc.id),{name:doc.name,category:doc.category,date:doc.date,description:doc.description});return}await savePatientDocument(doc)}
export async function deletePatientDocument(id:string):Promise<void>{if(serverMode){const r=await fetch(API_BASE_URL+'/doctor/files/'+encodeURIComponent(id),{method:'DELETE',credentials:'include'});if(!r.ok)throw Error((await r.json()).message??'Document could not be removed.');return}const db=await openDocumentDB();return new Promise((resolve,reject)=>{const tx=db.transaction('documents','readwrite');tx.objectStore('documents').delete(id);tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>{db.close();reject(tx.error)}})}
