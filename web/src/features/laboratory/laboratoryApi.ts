import {api,http,API_BASE_URL,ApiError,NetworkError} from '../../shared/api/http';
import type {DiagnosticReport,DiagnosticRequest,DiagnosticStore,ReportAction} from './diagnosticsData';
import type {ResultSubmission} from './DiagnosticsResultModal';
export type LabMutation={request:DiagnosticRequest;report:DiagnosticReport};
const version=(revision?:number)=>{if(!revision)throw Error('Refresh the laboratory worklist before changing this record.');return revision;};
export async function loadLaboratory(){await api.post('/laboratory/requests/sync',{});return api.get<DiagnosticStore>('/laboratory/catalog');}
export const collectLaboratorySample=(request:DiagnosticRequest)=>api.post<DiagnosticRequest>(`/laboratory/requests/${encodeURIComponent(request.id)}/collect`,{revision:version(request.revision)});
export const persistLaboratoryResult=(request:DiagnosticRequest,report:DiagnosticReport|undefined,data:ResultSubmission)=>report?api.put<LabMutation>(`/laboratory/reports/${encodeURIComponent(report.id)}/results`,{...data,revision:version(report.revision)}):api.post<LabMutation>(`/laboratory/requests/${encodeURIComponent(request.id)}/results`,{...data,requestRevision:version(request.revision)});
export const transitionLaboratoryReport=(report:DiagnosticReport,action:ReportAction,remarks:string,checks:string[])=>api.post<LabMutation>(`/laboratory/reports/${encodeURIComponent(report.id)}/transition`,{revision:version(report.revision),action,remarks,checks});
export const recordLaboratoryPrint=(id:string)=>api.post<DiagnosticReport>(`/laboratory/reports/${encodeURIComponent(id)}/print`,{});
export async function downloadLaboratoryPDF(id:string){
  let response:Response;try{response=await fetch(`${API_BASE_URL}/laboratory/reports/${encodeURIComponent(id)}/pdf`,{credentials:'include',signal:AbortSignal.timeout(15000)});}catch{throw new NetworkError('The laboratory report could not be downloaded.');}
  if(!response.ok){if(response.status===401)window.dispatchEvent(new Event('hms:session-expired'));const body=await response.json().catch(()=>null);throw new ApiError(body?.message??'The report is not available.',response.status);}
  const url=URL.createObjectURL(await response.blob()),link=document.createElement('a');link.href=url;link.download=`${id}.pdf`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export type LaboratoryMessage={id:string;role:'user'|'assistant';text:string;kind?:'analyse'|'compare'|'draft'|'history';reportId:string;context?:{report:DiagnosticReport;previous:DiagnosticReport[]}};
export const listLabConversations=(reportId:string)=>api.get<{id:string}[]>('/laboratory/assistant/conversations',{reportId});
export const getLabConversation=(id:string)=>api.get<{id:string;messages:LaboratoryMessage[]}>(`/laboratory/assistant/conversations/${id}`);
export const createLabConversation=(reportId:string,reference:string)=>api.post<{id:string}>('/laboratory/assistant/conversations',{reportId,reference});
export const sendLabMessage=(id:string,action:string,text:string)=>api.post<{user:LaboratoryMessage;assistant:LaboratoryMessage}>(`/laboratory/assistant/conversations/${id}/messages`,{action,text});
export type LabAttachment={id:string;reportId:string;name:string;mime:string;size:number;createdAt:string};
export const listLabAttachments=(reportId:string)=>api.get<LabAttachment[]>('/laboratory/attachments',{reportId});
export async function uploadLabAttachment(reportId:string,file:File){
 const mime=file.type==='application/pdf'||file.name.toLowerCase().endsWith('.pdf')?'application/pdf':file.name.toLowerCase().endsWith('.csv')?'text/csv':'text/plain';
 const query=new URLSearchParams({reportId,name:file.name,mime});return http<LabAttachment>(`/laboratory/attachments?${query}`,{method:'POST',body:file,headers:{'Content-Type':'application/octet-stream'},timeoutMs:20000});
}
