import {api} from '../../shared/api/http';
import {serverMode} from '../../shared/api/dataSource';
export type Assigned={patientNo:string;encounterNo:string;name:string;age:number;sex:string;ward:string;wardCode?:string;bed:string;type:string;status:string;active:boolean;admittedAt:string};
export type NursingRecord={id:string;patientNo:string;encounterNo:string;kind:'vitals'|'assessment';data:any;revision:number;recordedBy:string;recordedName:string;createdAt:string;updatedAt:string};
export type Workspace={patients:Assigned[];records:NursingRecord[]};
export const measurements=[['height','Height','cm'],['weight','Weight','kg'],['systolic','BP systolic','mmHg'],['diastolic','BP diastolic','mmHg'],['pulse','Pulse','bpm'],['temperature','Temperature','°C'],['spo2','SpO₂','%'],['respiratoryRate','Respiratory rate','/min']] as const;
export const bmi=(d:any)=>d.height&&d.weight?(d.weight/((d.height/100)**2)).toFixed(1):'Not recorded';
const demoPatients:Assigned[]=['A','B','C'].map((n,i)=>({patientNo:'DEMO-00'+(i+1),encounterNo:'DEMO-ENC-00'+(i+1),name:'Sample patient '+n,age:48+i*7,sex:i===1?'Female':'Male',ward:'Ward A',bed:'B0'+(i+1),type:'IP',status:'ADMITTED',active:true,admittedAt:new Date().toISOString()}));
function local():Workspace{try{return{patients:demoPatients,records:JSON.parse(localStorage.getItem('hms.nursing-demo')??'[]')}}catch{return{patients:demoPatients,records:[]}}}
export const loadWorkspace=()=>serverMode?api.get<Workspace>('/nurse/workspace'):Promise.resolve(local());
export async function saveRecord(input:{patientNo:string;encounterNo:string;kind:'assessment'|'vitals';data:any},user:{id:string;name:string},editing?:NursingRecord,reason=''){
 if(serverMode)return editing?api.put<NursingRecord>('/nurse/records/'+editing.id,{revision:editing.revision,data:input.data,reason}):api.post<NursingRecord>('/nurse/records',input);
 const now=new Date().toISOString(),row:NursingRecord={...input,id:editing?.id??crypto.randomUUID(),revision:(editing?.revision??0)+1,recordedBy:user.id,recordedName:user.name,createdAt:editing?.createdAt??now,updatedAt:now};const rows=local().records;localStorage.setItem('hms.nursing-demo',JSON.stringify([...rows.filter(r=>r.id!==row.id),row]));return row;
}
export const patientInfo=(p:Assigned)=>serverMode?api.get<any>('/nurse/patient',{patientNo:p.patientNo,encounterNo:p.encounterNo}):Promise.resolve({history:'Fictional design preview. No documented medical history.',visits:[{id:p.encounterNo,date:p.admittedAt,type:p.type,status:p.status,doctor:'Demo doctor',department:'General medicine'}],files:[]});
