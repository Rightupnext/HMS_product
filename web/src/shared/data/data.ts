import {clinicalRead} from '../../features/doctor-backend/store';
import {directoryPatients} from '../../features/patients/patientRecords';
import type {CaseSheet} from '../../features/clinical/clinicalRecords';
export const DEMO_DATE = '2026-10-23';
export type Page = 'dashboard'|'appointments'|'tasks'|'completed'|'queue'|'visit'|'case-sheet'|'summary'|'preferences'|'saved'|'notifications'|'notice'|'read'|'visit-completed'|'patients'|'prescriptions'|'investigations'|'inpatients'|'followups'|'assistant';
export type Patient = {id:string;name:string;age:number;sex:string;mobile:string;allergy:string;complaint:string;vitals:{bp:string;pulse:number|null;temp:number|null;spo2:number|null}};
export type ClinicalNotes = {complaints:string;examination:string;diagnosis:string;prescription:string;investigations:string;advice:string;followup:string};
export type Visit = {externalOnly?:boolean;frontOffice?:boolean;cancelled?:boolean;id:string;number:string;token:number;patientId:string;date:string;time:string;status:'Waiting'|'In progress'|'Completed';type:'OP';approved:boolean;checklist:boolean;notes:ClinicalNotes;clinical?:CaseSheet;consultationType?:string};
export type Appointment = {id:string;patientId:string;time:string;type:string;status:string;visitId?:string;date:string};
export type Task = {id:string;title:string;patientId:string;kind:string;priority:string;date:string;done:boolean;completedOn?:string};
export type Notice = {id:number;event:string;patientId:string;record:string;read:boolean;target:Page};
export type Preferences={view:Page;department:string;sort:string;alerts:boolean;reminders:boolean};
export type Filters={query:string;type:string;status:string;priority:string;from:string;to:string};
export const EMPTY_FILTERS:Filters={query:'',type:'All',status:'All',priority:'All',from:'',to:''};
export const EMPTY_NOTES:ClinicalNotes={complaints:'',examination:'',diagnosis:'',prescription:'',investigations:'',advice:'',followup:''};
export const SECTIONS:{key:keyof ClinicalNotes;label:string}[]=[{key:'complaints',label:'Complaints'},{key:'examination',label:'Clinical examination'},{key:'diagnosis',label:'Diagnosis'},{key:'prescription',label:'Prescription'},{key:'investigations',label:'Investigations'},{key:'advice',label:'Advice & follow-up'}];
export const patients:Patient[]=[
 {id:'PT-1024',name:'Rashiga',age:34,sex:'Female',mobile:'•••• 4621',allergy:'Penicillin',complaint:'Headache for 2 days',vitals:{bp:'118/76',pulse:78,temp:36.8,spo2:98}},
 {id:'PT-1035',name:'Arjun Kumar',age:44,sex:'Male',mobile:'•••• 5832',allergy:'No known allergies',complaint:'Routine consultation',vitals:{bp:'122/80',pulse:76,temp:36.7,spo2:99}},
 {id:'PT-1026',name:'Meera Shah',age:29,sex:'Female',mobile:'•••• 9148',allergy:'No known allergies',complaint:'Review of recent symptoms',vitals:{bp:'116/74',pulse:80,temp:36.6,spo2:98}},
 {id:'PT-1027',name:'Ravi Menon',age:58,sex:'Male',mobile:'•••• 5728',allergy:'No known allergies',complaint:'Follow-up review',vitals:{bp:'124/82',pulse:82,temp:36.8,spo2:97}},
 {id:'PT-1028',name:'Sara Ali',age:41,sex:'Female',mobile:'•••• 2814',allergy:'No known allergies',complaint:'General consultation',vitals:{bp:'120/78',pulse:77,temp:36.7,spo2:99}},
 {id:'P28000045',name:'Saranya',age:25,sex:'Female',mobile:'•••• 8520',allergy:'No known allergies',complaint:'Follow-up consultation',vitals:{bp:'117/75',pulse:79,temp:36.6,spo2:98}},
 {id:'PT-1008',name:'John Thomas',age:62,sex:'Male',mobile:'•••• 7293',allergy:'No known allergies',complaint:'Discharge review',vitals:{bp:'121/79',pulse:75,temp:36.7,spo2:98}}
];
export const initialVisits:Visit[]=[
 {id:'ENC-2026-1042',number:'V26000054',token:1,patientId:'PT-1024',date:DEMO_DATE,time:'09:30 AM',status:'In progress',type:'OP',approved:false,checklist:false,notes:{...EMPTY_NOTES,complaints:'Headache for 2 days'}},
 {id:'ENC-2026-1043',number:'V26000052',token:2,patientId:'P28000045',date:DEMO_DATE,time:'09:45 AM',status:'Waiting',type:'OP',approved:false,checklist:false,notes:{...EMPTY_NOTES}},
 {id:'ENC-2026-1044',number:'V26000053',token:3,patientId:'P28000045',date:DEMO_DATE,time:'10:00 AM',status:'Waiting',type:'OP',approved:false,checklist:false,notes:{...EMPTY_NOTES}},
 {id:'ENC-2026-1041',number:'V26000051',token:4,patientId:'P28000045',date:DEMO_DATE,time:'08:45 AM',status:'Completed',type:'OP',approved:true,checklist:true,notes:{complaints:'Follow-up review',examination:'Clinical examination reviewed.',diagnosis:'Assessment documented in approved record.',prescription:'None recorded',investigations:'None recorded',advice:'Treatment advice discussed.',followup:'Review as advised.'}}
];
export const initialAppointments:Appointment[]=[
 {id:'APT-101',patientId:'PT-1024',time:'09:30 AM',type:'Follow-up',status:'In progress',visitId:'ENC-2026-1042',date:DEMO_DATE},
 {id:'APT-102',patientId:'PT-1035',time:'09:45 AM',type:'Consultation',status:'Waiting',date:DEMO_DATE},
 {id:'APT-103',patientId:'PT-1026',time:'10:00 AM',type:'Consultation',status:'Waiting',date:DEMO_DATE},
 {id:'APT-104',patientId:'PT-1027',time:'10:15 AM',type:'Follow-up',status:'Checked in',date:DEMO_DATE},
 {id:'APT-105',patientId:'PT-1028',time:'10:30 AM',type:'Consultation',status:'Scheduled',date:DEMO_DATE}
];
export const initialTasks:Task[]=[{id:'TSK-101',title:'Review investigation result',patientId:'PT-1027',kind:'Investigation',priority:'High',date:DEMO_DATE,done:false},{id:'TSK-102',title:'Finalise consultation',patientId:'PT-1024',kind:'Consultation',priority:'High',date:DEMO_DATE,done:false},{id:'TSK-103',title:'Approve discharge summary',patientId:'PT-1008',kind:'Discharge summary',priority:'Normal',date:DEMO_DATE,done:false},{id:'TSK-104',title:'Complete treatment summary',patientId:'PT-1026',kind:'Treatment summary',priority:'Normal',date:DEMO_DATE,done:false},{id:'TSK-105',title:'Review AI summary draft',patientId:'PT-1028',kind:'AI summary',priority:'Normal',date:'2026-10-24',done:false},{id:'TSK-106',title:'Review investigation result',patientId:'PT-1027',kind:'Investigation',priority:'Normal',date:DEMO_DATE,done:true,completedOn:DEMO_DATE},{id:'TSK-107',title:'Finalise consultation',patientId:'PT-1024',kind:'Consultation',priority:'Normal',date:DEMO_DATE,done:true,completedOn:DEMO_DATE}];
export const initialNotices:Notice[]=[{id:1,event:'Investigation result ready',patientId:'PT-1027',record:'INV-2028',read:false,target:'investigations'},{id:2,event:'Appointment checked in',patientId:'PT-1035',record:'APT-102',read:false,target:'appointments'},{id:3,event:'AI summary ready for review',patientId:'PT-1024',record:'AI-1024',read:false,target:'assistant'}];
export const defaultPrefs:Preferences={view:'dashboard',department:'General medicine',sort:'Priority',alerts:true,reminders:true};
export function patientById(id:string):Patient{const key=id==='PT-1009'||id==='PT-1030'?'PT-1008':id;const existing=patients.find(p=>p.id===key);if(existing)return existing;const p=directoryPatients.find(p=>p.id===key);if(!p)throw new Error('Patient context unavailable: '+key);return{id:p.id,name:p.name,age:p.age,sex:p.sex,mobile:p.mobile,allergy:'Not documented',complaint:'Not documented',vitals:{bp:'Not documented',pulse:null,temp:null,spo2:null}}}
export function loadLocal<T>(key:string,fallback:T):T{try{return clinicalRead('prems.v2.'+key,fallback)}catch{return fallback}}
