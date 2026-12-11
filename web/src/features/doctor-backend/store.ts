import {api,ApiError} from '../../shared/api/http';
import {serverMode} from '../../shared/api/dataSource';
export const clinicalDefaults:Record<string,unknown>={visits:[],prescriptions:[],'lab-requests':[],'ward-records':{rounds:[],progress:[],summaries:[]},followups:{appointments:[],drafts:[],instructions:[]},'ai-drafts':[],'history-reviews':{}};
type State={revision:number;payload:unknown};const states:Record<string,State>={};const pending:{kind:string;payload:unknown}[]=[];let running=false,error='',conflict=false;let ready=false;
const signal=()=>window.dispatchEvent(new Event('hms:clinical-sync'));
export const doctorSync=()=>({ready,pending:pending.length,error,conflict});
export function setClinicalState(data:Record<string,State>){for(const kind of Object.keys(clinicalDefaults))states[kind]=data[kind]??{revision:0,payload:clinicalDefaults[kind]};ready=true;error='';conflict=false;pending.length=0;signal()}
export function clinicalRead<T>(key:string,fallback:T):T{const kind=key.replace(/^prems.v2./,'');if(serverMode&&kind in clinicalDefaults){return structuredClone((states[kind]?.payload??clinicalDefaults[kind]) as T)}try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}}
export function clinicalWrite(key:string,payload:unknown){const kind=key.replace(/^prems.v2./,'');if(!serverMode||!(kind in clinicalDefaults)){localStorage.setItem(key,JSON.stringify(payload));return}if(!ready)throw Error('Clinical records are still loading.');if(error)throw Error(error);if(JSON.stringify(states[kind].payload)===JSON.stringify(payload))return;states[kind].payload=structuredClone(payload);pending.push({kind,payload:structuredClone(kind==='visits'?(payload as any[]).filter(v=>!v.externalOnly):payload)});signal();void flush()}
async function flush(){if(running||error)return;running=true;try{while(pending.length){const change=pending[0];const saved=await api.put<State>('/doctor/state/'+change.kind,{revision:states[change.kind].revision,payload:change.payload});states[change.kind].revision=saved.revision;pending.shift();signal()}}catch(e){error=e instanceof Error?e.message:'Clinical save failed.';conflict=e instanceof ApiError&&e.status===409;signal()}finally{running=false;signal()}}
export function retryClinicalSave(){if(conflict)return;error='';signal();void flush()}
export function pendingClinicalExport(){return JSON.stringify({pending,states},null,2)}
export function primeVisits(visits:unknown[]){states.visits.payload=visits}
export function clearClinicalState(){for(const key of Object.keys(states))delete states[key];pending.length=0;ready=false;error='';conflict=false}
