import { useEffect,useRef, useState } from 'react';
import { Alert, App, Button, Input, Table, Upload } from 'antd';
import { BarChartOutlined, FileAddOutlined, HistoryOutlined, PaperClipOutlined, RobotOutlined, SendOutlined, SyncOutlined } from '@ant-design/icons';
import type { UploadFile } from 'antd';
import { DiagnosticReport, DiagnosticStore, previousReports } from './diagnosticsData';
import { ReportDocument } from './DiagnosticsReports';
import { formatDate, StatusBadge,useLaboratoryMode } from './DiagnosticsUI';
import {listLabConversations,getLabConversation,createLabConversation,sendLabMessage,listLabAttachments,uploadLabAttachment,type LaboratoryMessage} from './laboratoryApi';
import {API_BASE_URL} from '../../shared/api/http';

type AssistantAction = 'analyse'|'compare'|'draft'|'history';
type Conversation = { id:number|string;role:'user'|'assistant';text:string;reportId?:string;kind?:AssistantAction;context?:{report:DiagnosticReport;previous:DiagnosticReport[]} };
const actions:{key:AssistantAction;title:string;description:string;icon:React.ReactNode}[] = [
  {key:'analyse',title:'Analyze Lab Results',description:'Review recorded values and missing fields',icon:<BarChartOutlined/>},
  {key:'compare',title:'Compare Previous Results',description:'Compare the same patient and investigation',icon:<SyncOutlined/>},
  {key:'draft',title:'Generate Report Draft',description:'Prepare the recorded results for review',icon:<FileAddOutlined/>},
  {key:'history',title:'Summarize Lab History',description:'View previous released laboratory reports',icon:<HistoryOutlined/>},
];
export default function DiagnosticsAssistant({store,selectedId,onSelect,onWorkflow,onSubmit}:{store:DiagnosticStore;selectedId:string;onSelect:(id:string)=>void;onWorkflow:(id:string)=>void;onSubmit:(id:string)=>void}) {
  const selected = store.reports.find(r=>r.id===selectedId);const {demo}=useLaboratoryMode();const [busy,setBusy]=useState(false);
  const sessions=useRef(new Map<string,Promise<{id:string;messages:LaboratoryMessage[]}>>());
  const [identifier,setIdentifier] = useState(selected?.requestId || (demo?'LAB-1001':''));
  const [question,setQuestion] = useState(''); const [messages,setMessages] = useState<Conversation[]>([]);
  const [attachments,setAttachments] = useState<UploadFile[]>([]); const latest=useRef<HTMLDivElement>(null);
  const {message}=App.useApp();
  function session(report:DiagnosticReport,reference:string){
    const existing=sessions.current.get(report.id);if(existing)return existing;
    const pending=(async()=>{const previous=await listLabConversations(report.id);return previous[0]?getLabConversation(previous[0].id):{...(await createLabConversation(report.id,reference)),messages:[] as LaboratoryMessage[]};})();sessions.current.set(report.id,pending);pending.catch(()=>sessions.current.delete(report.id));return pending;
  }
  useEffect(()=>{if(demo||!selected)return;let live=true;setIdentifier(selected.requestId);Promise.all([session(selected,selected.requestId),listLabAttachments(selected.id)]).then(([thread,files])=>{if(!live)return;setMessages(thread.messages);setAttachments(files.map(file=>({uid:file.id,name:file.name,status:'done' as const,url:API_BASE_URL+'/laboratory/attachments/'+file.id})));}).catch(error=>{if(live)message.error(error.message);});return()=>{live=false;};},[demo,selectedId]);
  function findReport():DiagnosticReport|undefined {
    const term=identifier.trim().toLowerCase();
    if(!term){message.warning('Enter a patient, investigation request or report ID.');return;}
    const report=store.reports.slice().sort((a,b)=>b.date.localeCompare(a.date)).find(r=>{
      const request=store.requests.find(q=>q.id===r.requestId);
      return [r.id,r.requestId,request?.patientId,request?.patientName].some(v=>v?.toLowerCase()===term);
    });
    if(!report){message.warning('No report matches this record. Use an ID from Reports.');return;}
    onSelect(report.id);return report;
  }
  async function run(action:AssistantAction,prompt?:string) {
    if(busy)return;
    const report=findReport();if(!report)return;
    if(!demo){setBusy(true);try{const thread=await session(report,identifier);const result=await sendLabMessage(thread.id,action,prompt||actions.find(item=>item.key===action)!.title+' for '+report.requestId);thread.messages.push(result.user,result.assistant);setMessages([...thread.messages]);setQuestion('');}catch(error){message.error((error as Error).message);}finally{setBusy(false);}return;}
    const request=store.requests.find(r=>r.id===report.requestId)!;
    const text=action==='compare'?'I matched reports for the same patient and investigation. The table shows recorded numerical changes only.':
      action==='draft'?'The draft below uses the saved result values. Preview it and send it for review when it is ready.':
      action==='history'?'Here are the earlier released reports available for this patient and investigation.':
      `I found ${report.values.length} recorded result ${report.values.length===1?'value':'values'} for ${request.patientName}. Review the source units and reference ranges before interpreting these results.`;
    const stamp=Date.now();setMessages(v=>[...v,{id:stamp,role:'user',text:prompt||`${actions.find(a=>a.key===action)!.title} for ${report.requestId}.`},{id:stamp+1,role:'assistant',text,reportId:report.id,kind:action}]);
    setQuestion('');setTimeout(()=>latest.current?.scrollIntoView({behavior:'smooth',block:'nearest'}),100);
  }
  function ask(){if(!question.trim()){message.warning('Enter a question or choose an action.');return;}const text=question.trim();const action:AssistantAction=/compar|previous|change|trend/i.test(text)?'compare':/draft|generat|prepare/i.test(text)?'draft':/history|summari[sz]/i.test(text)?'history':'analyse';run(action,text);}
  return <div className="dc-assistant">
    <section className="dc-detail-section dc-assistant-panel">
      <div className="dc-workflow-heading"><h2><RobotOutlined/> How can I assist you today?</h2><span className="dc-preview-pill">{demo?'Record assistant preview':'Connected record assistant'}</span></div>
      <p className="dc-detail-copy">Enter a Patient ID, Investigation Request ID, or Report ID to work with saved laboratory results.</p>
      <label className="dc-input-label" htmlFor="dc-assistant-record">Patient / Investigation / Report ID</label>
      <Input.Search id="dc-assistant-record" value={identifier} onChange={e=>setIdentifier(e.target.value)} placeholder={demo?'Enter PAT-1001, LAB-1001 or RPT-1001':'Enter a patient, request or report ID'} enterButton="Load record" onSearch={()=>{const r=findReport();if(r)message.success(`Loaded ${r.id}.`);}}/>
      {selected&&<div className="dc-selected-context"><div><strong>{store.requests.find(q=>q.id===selected.requestId)?.patientName}</strong><span>{selected.id} · {store.requests.find(q=>q.id===selected.requestId)?.investigation}</span></div><StatusBadge status={selected.status}/><Button type="link" onClick={()=>onWorkflow(selected.id)}>Open workflow</Button></div>}
      <h3 className="dc-assistant-prompt">What would you like to do?</h3>
      <div className="dc-assistant-actions">{actions.map(action=><button key={action.key} disabled={busy} onClick={()=>run(action.key)}>{action.icon}<span><strong>{action.title}</strong><small>{action.description}</small></span></button>)}</div>
      <p className="dc-form-help">{demo?'This preview organizes saved sample records and calculates numerical changes. A live AI service is not connected.':'Conversations are saved to the laboratory record. This service compares stored values and does not generate clinical diagnoses.'}</p>
      {messages.length>0&&<div className="dc-conversation" aria-live="polite">{messages.map(m=><div key={m.id} className={`dc-message-group dc-message-${m.role}`}>
        <div className="dc-message"><strong>{m.role==='user'?'You':'AI Lab Assistant · Record preview'}</strong><p>{m.text}</p></div>
        {m.reportId&&m.kind&&<AssistantResponse report={m.context?.report??store.reports.find(r=>r.id===m.reportId)!} store={m.context?{...store,reports:[m.context.report,...m.context.previous]}:store} kind={m.kind} onWorkflow={()=>onWorkflow(m.reportId!)} onSubmit={()=>onSubmit(m.reportId!)}/>}
      </div>)}<div ref={latest}/></div>}
      <label className="dc-input-label" htmlFor="dc-assistant-question">Ask AI</label><Input.TextArea id="dc-assistant-question" value={question} maxLength={2000} rows={4} onChange={e=>setQuestion(e.target.value)} placeholder="Ask about the selected patient's results, request a comparison, or prepare a report draft…" onKeyDown={e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();ask();}}}/>
      {attachments.length>0&&<Alert className="dc-attachment-notice" type="info" showIcon title={demo?'Attachment added to the preview':'Laboratory attachment saved'} description={demo?'Files remain in this browser session. Their contents are not uploaded or interpreted by an AI service.':'Files are attached to the selected report. They are not interpreted by an AI service.'}/>}
      <div className="dc-page-actions"><Upload accept=".pdf,.txt,.csv" maxCount={demo?1:undefined} fileList={attachments} showUploadList={{showRemoveIcon:demo}} beforeUpload={async file=>{if(file.size>10*1024*1024){message.error('Choose a file smaller than 10 MB.');return Upload.LIST_IGNORE;}if(demo)return false;const report=findReport();if(!report)return Upload.LIST_IGNORE;setBusy(true);try{const saved=await uploadLabAttachment(report.id,file);setAttachments(previous=>[...previous,{uid:saved.id,name:saved.name,status:'done',url:API_BASE_URL+'/laboratory/attachments/'+saved.id}]);message.success('Laboratory attachment saved.');}catch(error){message.error((error as Error).message);}finally{setBusy(false);}return Upload.LIST_IGNORE;}} onChange={({fileList})=>{if(demo)setAttachments(fileList);}}><Button icon={<PaperClipOutlined/>}>Attach Lab Report</Button></Upload><Button type="primary" loading={busy} icon={<SendOutlined/>} onClick={ask}>Ask AI</Button></div>
    </section>
  </div>;
}
function AssistantResponse({report,store,kind,onWorkflow,onSubmit}:{report:DiagnosticReport;store:DiagnosticStore;kind:AssistantAction;onWorkflow:()=>void;onSubmit:()=>void}) {
  const request=store.requests.find(q=>q.id===report.requestId)!;const previous=previousReports(store,report);
  if(kind==='draft')return <section className="dc-assistant-response"><h3>Diagnostic Report Draft · {report.id}</h3><p className="dc-detail-copy">{report.status} · Patient details, saved values and source reference ranges.</p><details className="dc-source-preview"><summary>Preview report draft</summary><ReportDocument report={report} request={request}/></details><div className="dc-inline-actions"><Button onClick={onWorkflow}>Preview Draft</Button><Button type="primary" disabled={report.status!=='Draft'} onClick={onSubmit}>{report.status==='Draft'?'Send for Review':'Already submitted'}</Button></div></section>;
  if(kind==='history')return <section className="dc-assistant-response"><h3>Laboratory History</h3><p className="dc-detail-copy">{request.patientName} · {request.investigation}</p>{previous.length?<div className="dc-table-wrap"><Table rowKey="id" dataSource={previous} pagination={false} columns={[{title:'Report',dataIndex:'id'},{title:'Date',dataIndex:'date',render:v=>formatDate(v)},{title:'Status',dataIndex:'status',render:v=><StatusBadge status={v}/>}]} /></div>:<p className="dc-detail-copy">No earlier released reports are available for this patient and investigation.</p>}</section>;
  if(kind==='compare'){
    const older=previous[0];
    const rows=report.values.map(current=>{const past=older?.values.find(v=>v.parameter===current.parameter);const a=Number(past?.value.replace(/,/g,'')),b=Number(current.value.replace(/,/g,''));const comparable=!!past&&past.unit===current.unit&&Number.isFinite(a)&&Number.isFinite(b);return{parameter:current.parameter,previous:past?`${past.value} ${past.unit}`:'Not available',current:`${current.value} ${current.unit}`,change:!comparable?'Not comparable':a===b?'Unchanged':b>a?'Increased':'Decreased'};});
    return <section className="dc-assistant-response"><h3>Laboratory Result Comparison</h3><p className="dc-detail-copy">{request.patientName} · {request.investigation} · {report.requestId}</p>{!older&&<Alert type="info" title="No previous released report is available for this patient and investigation."/>}<div className="dc-table-wrap"><Table rowKey="parameter" dataSource={rows} pagination={false} scroll={{x:550}} columns={[{title:'Parameter',dataIndex:'parameter'},{title:`Previous${older?' · '+formatDate(older.date):''}`,dataIndex:'previous'},{title:`Current · ${formatDate(report.date)}`,dataIndex:'current'},{title:'Change',dataIndex:'change'}]}/></div><p className="dc-form-help">Numerical trends only; these are not diagnostic conclusions. Comparisons require matching units.</p></section>;
  }
  const missing=report.values.filter(v=>!v.reference||v.reference==='Not supplied'||v.reference.includes('See source')).map(v=>v.parameter);
  return <section className="dc-assistant-response"><h3>Recorded Laboratory Results</h3><p className="dc-detail-copy">{request.patientName} · {report.id} · {formatDate(report.date)}</p><div className="dc-table-wrap"><Table rowKey="parameter" dataSource={report.values} pagination={false} scroll={{x:550}} columns={[{title:'Parameter',dataIndex:'parameter'},{title:'Result',dataIndex:'value'},{title:'Unit',dataIndex:'unit'},{title:'Reference Range',dataIndex:'reference'}]}/></div>{missing.length>0&&<Alert type="warning" showIcon title="Source reference ranges need review" description={missing.join(', ')}/>}<p className="dc-form-help">Values are shown as entered. Clinical interpretation and report approval require review.</p></section>;
}
