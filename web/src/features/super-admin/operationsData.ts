import {api} from '../../shared/api/http';
import {serverMode} from '../../shared/api/dataSource';
import {initialVisits,initialAppointments,patients} from '../../shared/data/data';
import {directoryPatients} from '../patients/patientRecords';
import {clinicalRead} from '../doctor-backend/store';
import {loadPreview} from '../ot/otData';
import {pharmacyDemo} from '../pharmacy/pharmacyDemo';
import {normalize,type Row} from './operationsConfig';
export type Dataset={rows:Row[];limited:boolean;limit:number;generatedAt:string};
function preview(source:string):Row[]{
 const visits=clinicalRead<Row[]>('prems.v2.visits',initialVisits as Row[]);
 const p=pharmacyDemo;
 const lookup=(r:any)=>({...r,patientName:patients.find(p=>p.id===r.patientId)?.name});
 const patientRows=directoryPatients.map(p=>({...p,patientNo:p.id,gender:p.sex,registrationType:p.type,date:p.registered??'',status:'Registered'}));
 const admissions=directoryPatients.filter(p=>p.admission).map(p=>({id:p.admission!.id,admissionNo:p.admission!.id,patientId:p.id,patientName:p.name,date:p.admission!.date,bedCode:p.admission!.location,status:'ADMITTED'}));
 switch(source){
 case 'patients':return patientRows;
 case 'visits':case 'consultations':return visits.map(lookup);
 case 'appointments':return clinicalRead<any>('prems.v2.followups',{appointments:initialAppointments}).appointments.map(lookup);
 case 'admissions':return admissions;
 case 'prescriptions':case 'approvals':return clinicalRead<Row[]>('prems.v2.'+(source==='approvals'?'ai-drafts':'prescriptions'),[]).map(lookup);
 case 'wardClinical':{const w=clinicalRead<any>('prems.v2.ward-records',{rounds:[],progress:[],summaries:[]});return Object.entries(w).flatMap(([section,items])=>Array.isArray(items)?items.map(r=>({...r,section})):[])}
 case 'pharmacyStock':return p.batches.map(b=>({...b,medicine:p.masters.find(m=>m.id===b.medicineId)}));
 case 'pharmacyPurchases':return p.purchases.map(r=>({...r,supplier:p.masters.find(m=>m.id===r.supplierId)}));
 case 'pharmacySales':return p.operations.filter(r=>r.kind==='sale');
 case 'grn':return p.receipts;
 case 'movements':return p.movements;
 case 'ot':return loadPreview().cases.map(r=>({...r,patientName:r.patient,patientId:r.patientNo}));
 default:return [];
 }
}
export async function dataset(source:string,scope='reports',category=''):Promise<Dataset>{
 const d=serverMode?await api.get<Dataset>('/super-admin/datasets/'+source,{scope,category}):{rows:preview(source),limited:false,limit:2000,generatedAt:new Date().toISOString()};
 return {...d,rows:d.rows.map(r=>normalize(source,r))};
}

