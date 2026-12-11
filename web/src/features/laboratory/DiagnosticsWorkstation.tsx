import {TopbarGreeting} from '../../shared/ui/ShellChrome';
import { useEffect, useState } from 'react';
import { Alert, App, Avatar, Badge, Button, ConfigProvider, DatePicker, Input, Popover, Select, Table, Spin } from 'antd';
import { AlertOutlined, BarChartOutlined, BellOutlined, DashboardOutlined, EditOutlined, LogoutOutlined, RightOutlined, RobotOutlined, SearchOutlined, UnorderedListOutlined } from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import type { ColumnsType } from 'antd/es/table';
import LiveClock from '../../shared/ui/LiveClock';
import { DiagnosticReport, DiagnosticRequest, DiagnosticStore, printDiagnosticReport, readDiagnostics, ReportAction, transitionReport, writeDiagnostics } from './diagnosticsData';
import DiagnosticsResultModal, { type ResultSubmission } from './DiagnosticsResultModal';
import DiagnosticsAssistant from './DiagnosticsAssistant';
import { PatientReportDetails, ReportsList, ReportWorkflow } from './DiagnosticsReports';
import { emptyTable, formatDate, Metrics, StatusBadge } from './DiagnosticsUI';
import './diagnostics-styles.css';
import {serverMode} from '../../shared/api/dataSource';
import {LaboratoryModeContext} from './DiagnosticsUI';
import {loadLaboratory,collectLaboratorySample,persistLaboratoryResult,transitionLaboratoryReport,recordLaboratoryPrint,type LabMutation} from './laboratoryApi';

type DCPage = 'dashboard'|'investigation-requests'|'result-entry'|'backdate-alerts'|'reports'|'ai-assistant';
type Navigation = { page:DCPage; reportId?:string; workflow?:boolean };
const PAGE_META:Record<DCPage,{title:string;desc:string}> = {
  dashboard:{title:'Laboratory Dashboard',desc:'Monitor investigation requests, sample collection, result entry and report release.'},
  'investigation-requests':{title:'Investigation Requests',desc:'View investigation requests and initiate sample collection.'},
  'result-entry':{title:'Result Entry',desc:'Enter and manage results for collected samples.'},
  'backdate-alerts':{title:'Backdate Alerts',desc:'Monitor backdated investigation entries, review linked records and track approval status.'},
  reports:{title:'Reports',desc:'Access diagnostic reports, view investigation findings and print released patient reports.'},
  'ai-assistant':{title:'AI Lab Assistant',desc:'Laboratory documentation, recorded result comparisons and report review.'},
};
const NAV_ITEMS:{page:DCPage;label:string;icon:React.ReactNode}[] = [
  {page:'dashboard',label:'Dashboard',icon:<DashboardOutlined/>},
  {page:'investigation-requests',label:'Investigation Requests',icon:<UnorderedListOutlined/>},
  {page:'result-entry',label:'Result Entry',icon:<EditOutlined/>},
  {page:'backdate-alerts',label:'Backdate Alerts',icon:<AlertOutlined/>},
  {page:'reports',label:'Reports',icon:<BarChartOutlined/>},
  {page:'ai-assistant',label:'AI Lab Assistant',icon:<RobotOutlined/>},
];
function readNavigation():Navigation {
  try {
    const [,page,id,stage]=location.hash.replace(/^#/,'').split('/');
    if(NAV_ITEMS.some(n=>n.page===page)) return {page:page as DCPage,reportId:id?decodeURIComponent(id):undefined,workflow:stage==='workflow'};
  } catch { /* Invalid deep links open the dashboard. */ }
  return {page:'dashboard'};
}
export interface DiagnosticsProps { userName?:string;onLogout?:()=>void;demo?:boolean }
export default function DiagnosticsWorkstation({userName='Ragul',onLogout,demo=!serverMode}:DiagnosticsProps) {
  const {message}=App.useApp();
  const [store,setStore]=useState<DiagnosticStore>(()=>demo?readDiagnostics():{version:1,requests:[],reports:[]});
  const [loading,setLoading]=useState(!demo),[saving,setSaving]=useState(false),[loadError,setLoadError]=useState('');
  const [nav,setNav]=useState<Navigation>(readNavigation);
  const [selectedId,setSelectedId]=useState(demo?'RPT-1001':'');
  const [editing,setEditing]=useState<{requestId:string;reportId?:string}|null>(null);
  useEffect(()=>{if(demo)return;let live=true;loadLaboratory().then(next=>{if(live){setStore(next);setSelectedId(next.reports[0]?.id??'');}}).catch(error=>{if(live)setLoadError(error.message);}).finally(()=>{if(live)setLoading(false);});return()=>{live=false;};},[demo]);
  async function refresh(){setLoading(true);setLoadError('');try{setStore(await loadLaboratory());}catch(error){setLoadError((error as Error).message);}finally{setLoading(false);}}
  function mergeSaved(saved:LabMutation){setStore(previous=>({...previous,requests:previous.requests.map(request=>request.id===saved.request.id?saved.request:request),reports:previous.reports.some(report=>report.id===saved.report.id)?previous.reports.map(report=>report.id===saved.report.id?saved.report:report):[saved.report,...previous.reports]}));}
  useEffect(()=>{const listener=()=>setNav(readNavigation());window.addEventListener('hashchange',listener);return()=>window.removeEventListener('hashchange',listener);},[]);
  function navigate(next:Navigation){setNav(next);location.hash=`lab/${next.page}${next.reportId?'/'+encodeURIComponent(next.reportId):''}${next.workflow?'/workflow':''}`;window.scrollTo({top:0});}
  function commit(next:DiagnosticStore):boolean {
    try {writeDiagnostics(next);setStore(next);return true;}
    catch {message.error('Changes could not be saved to browser storage. Your current data has been kept.');return false;}
  }
  function openWorkflow(id:string){setSelectedId(id);navigate({page:'reports',reportId:id,workflow:true});}
  function openReport(id:string){navigate({page:'reports',reportId:id});}
  function editRequest(request:DiagnosticRequest){
    const report=store.reports.find(r=>r.requestId===request.id);
    if(report && !['Draft','Correction required'].includes(report.status)){openWorkflow(report.id);return;}
    if(request.status==='Requested'){message.warning('Collect the sample before entering results.');return;}
    setEditing({requestId:request.id,reportId:report?.id});
  }
  async function collect(request:DiagnosticRequest){
    if(request.status!=='Requested')return;
    if(!demo){if(saving)return;setSaving(true);try{const saved=await collectLaboratorySample(request);setStore(previous=>({...previous,requests:previous.requests.map(row=>row.id===saved.id?saved:row)}));message.success('Sample collection recorded.');}catch(error){message.error((error as Error).message);}finally{setSaving(false);}return;}
    if(commit({...store,requests:store.requests.map(r=>r.id===request.id?{...r,status:'Collected',collectedAt:new Date().toISOString()}:r)}))message.success(`Sample collection recorded for ${request.patientName}.`);
  }
  async function saveResult(data:ResultSubmission):Promise<boolean> {
    if(!editing)return false;
    const request=store.requests.find(r=>r.id===editing.requestId);if(!request || request.status==='Requested'){message.error('Collect this sample before saving a result.');return false;}
    const old=store.reports.find(r=>r.id===editing.reportId);
    if(old && !['Draft','Correction required'].includes(old.status)){message.error('This report is already in review and cannot be edited.');return false;}
    if(!demo){if(saving)return false;setSaving(true);try{const saved=await persistLaboratoryResult(request,old,data);mergeSaved(saved);setSelectedId(saved.report.id);message.success('Laboratory result saved.');return true;}catch(error){message.error((error as Error).message);return false;}finally{setSaving(false);}}
    const at=new Date().toISOString();
    const report:DiagnosticReport={
      id:old?.id??`RPT-${Date.now()}`,requestId:request.id,date:data.date,values:data.values,remark:data.remark,notes:data.notes,
      resultChecked:data.resultChecked,status:'Draft',version:(old?.version??1)+(old?.status==='Correction required'?1:0),previous:data.previous,
      reviewChecks:[],reviewRemarks:'',approvalRemarks:'',createdAt:old?.createdAt??at,
      audit:[...(old?.audit??[]),{action:old?'Result corrected / updated':'Result entered',actor:userName,at}],
    };
    const next:DiagnosticStore={...store,requests:store.requests.map(r=>r.id===request.id?{...r,status:'Result entered'}:r),reports:old?store.reports.map(r=>r.id===old.id?report:r):[report,...store.reports]};
    if(!commit(next))return false;setSelectedId(report.id);message.success('Result saved. The report draft is available in Reports.');return true;
  }
  async function reportAction(id:string,action:ReportAction,remarks='',checks:string[]=[]):Promise<boolean> {
    const report=store.reports.find(r=>r.id===id);if(!report){message.error('Report not found.');return false;}
    if(!demo){if(saving)return false;setSaving(true);try{mergeSaved(await transitionLaboratoryReport(report,action,remarks,checks));message.success('Laboratory report updated.');return true;}catch(error){message.error((error as Error).message);return false;}finally{setSaving(false);}}
    try {
      const updated=transitionReport(report,action,userName,remarks,checks);
      const next:DiagnosticStore={...store,reports:store.reports.map(r=>r.id===id?updated:r),requests:store.requests.map(r=>r.id===report.requestId?{...r,status:updated.status==='Released'?'Completed':updated.status==='Pending approval'?'Verified':'Result entered'}:r)};
      if(!commit(next))return false;message.success(updated.audit.at(-1)!.action);return true;
    }catch(e){message.error((e as Error).message);return false;}
  }
  async function print(id:string){
    const report=store.reports.find(r=>r.id===id),request=store.requests.find(r=>r.id===report?.requestId);if(!report||!request)return;
    if(!demo){try{const saved=await recordLaboratoryPrint(id);setStore(previous=>({...previous,reports:previous.reports.map(row=>row.id===saved.id?saved:row)}));printDiagnosticReport(saved,request);}catch(error){message.error((error as Error).message);}return;}
    try {printDiagnosticReport(report,request);commit({...store,reports:store.reports.map(r=>r.id===id?{...r,printedAt:new Date().toISOString()}:r)});}catch(e){message.error((e as Error).message);}
  }
  const selectedReport=store.reports.find(r=>r.id===(nav.reportId||selectedId));
  const selectedRequest=store.requests.find(r=>r.id===selectedReport?.requestId);
  const missingReport=!!nav.reportId&&!selectedReport;
  const details=nav.page==='reports'&&!!nav.reportId;
  const meta=details?{title:'Patient Report Details',desc:'View patient information, investigation findings and report verification details.'}:PAGE_META[nav.page];
  const outstanding=store.reports.filter(r=>r.status==='Pending verification'||r.status==='Pending approval');
  function renderPage(){
    if(loading)return <div className="lab-loading"><Spin/><p>Loading laboratory records…</p></div>;
    if(loadError)return <Alert type="error" showIcon title="Laboratory records unavailable" description={loadError} action={<Button onClick={refresh}>Retry</Button>}/>;
    if(missingReport)return <Alert type="warning" showIcon title="Report not found" description="This report is not available in the current preview records." action={<Button onClick={()=>navigate({page:'reports'})}>Back to reports</Button>}/>;
    if(details&&selectedReport&&selectedRequest)return nav.workflow?<ReportWorkflow key={`${selectedReport.id}-${selectedReport.status}-${selectedReport.revision??0}`} report={selectedReport} request={selectedRequest} onAction={(action,remarks,checks)=>reportAction(selectedReport.id,action,remarks,checks)} onEdit={()=>editRequest(selectedRequest)} onBack={()=>openReport(selectedReport.id)} onPrint={()=>print(selectedReport.id)}/>:<PatientReportDetails report={selectedReport} request={selectedRequest} onBack={()=>navigate({page:'reports'})} onWorkflow={()=>openWorkflow(selectedReport.id)} onPrint={()=>print(selectedReport.id)}/>;
    switch(nav.page){
      case 'dashboard':return <Dashboard store={store} onNavigate={page=>navigate({page})} onRequest={editRequest}/>;
      case 'investigation-requests':case 'result-entry':case 'backdate-alerts':return <RequestsList key={nav.page} kind={nav.page} store={store} onCollect={collect} onEdit={editRequest} onReport={openReport}/>;
      case 'reports':return <ReportsList store={store} onOpen={openReport} onPrint={print}/>;
      case 'ai-assistant':return <DiagnosticsAssistant store={store} selectedId={selectedId} onSelect={setSelectedId} onWorkflow={openWorkflow} onSubmit={async id=>{if(await reportAction(id,'submit'))openWorkflow(id);}}/>;
    }
  }
  return <LaboratoryModeContext.Provider value={{demo,canVerify:demo||!!store.capabilities?.verify,canApprove:demo||!!store.capabilities?.approve}}><ConfigProvider componentDisabled={saving} theme={{token:{colorPrimary:'#1a6fb5',colorPrimaryHover:'#0f5a96',colorText:'#1c2b3a',colorTextSecondary:'#758490',colorBorder:'#dae3eb',colorBgContainer:'#ffffff',colorBgContainerDisabled:'#f4f8fb',colorTextDisabled:'#758490',borderRadius:5,controlHeight:38,fontSize:12,fontFamily:"'Poppins','Segoe UI',Arial,sans-serif"},components:{Table:{headerBg:'#e3ecf3',headerColor:'#3b4a5a',rowHoverBg:'#f3f7fa'},Input:{activeBorderColor:'#648baa',hoverBorderColor:'#648baa'},Select:{activeBorderColor:'#648baa',hoverBorderColor:'#648baa'}}}}>
    <div className="dc-shell"><aside className="dc-sidebar"><div className="dc-sidebar-brand"><span className="hms-brand" aria-label="HMS"><span className="hms-brand-mark">+</span><span className="hms-brand-text">HMS<small>Hospital Management</small></span></span></div><div className="dc-sidebar-label">Laboratory workspace</div><nav className="dc-navigation" aria-label="Laboratory navigation">{NAV_ITEMS.map(n=><button key={n.page} className={`dc-nav-item${nav.page===n.page?' active':''}`} aria-current={nav.page===n.page?'page':undefined} disabled={saving} onClick={()=>navigate({page:n.page})}>{n.icon}{n.label}</button>)}</nav></aside>
      <div className="dc-main"><header className="dc-topbar"><TopbarGreeting title="Laboratory"/><div className="dc-topbar-right"><LiveClock/><Popover trigger="click" placement="bottomRight" title="Reports awaiting action" content={<div className="dc-notifications">{outstanding.length?outstanding.map(r=><button key={r.id} onClick={()=>openWorkflow(r.id)}><strong>{r.id}</strong><span>{r.status}</span></button>):<p>No reports awaiting review or approval.</p>}</div>}><button className="dc-notif-btn" aria-label={`Notifications: ${outstanding.length} reports awaiting action`}><BellOutlined/><Badge count={outstanding.length} size="small"/></button></Popover><Popover trigger="click" placement="bottomRight" content={<div className="dc-account-menu"><div><strong>{userName}</strong><span>Laboratory &amp; Diagnostics</span></div>{onLogout&&<Button type="text" icon={<LogoutOutlined/>} onClick={onLogout}>Sign out</Button>}</div>}><button className="dc-account" aria-label="Open laboratory profile menu"><Avatar className="dc-user-avatar">{userName.charAt(0).toUpperCase()}</Avatar><span>{userName}</span></button></Popover></div></header>
        <main className="dc-content"><div className="dc-page-head"><div><span className="dc-eyebrow">Laboratory workspace</span><h1>{meta.title}</h1><p>{meta.desc}</p></div><span className="dc-preview-pill">Design preview · Saved in this browser</span></div><Spin spinning={saving} delay={120}>{renderPage()}</Spin>{!demo&&!loading&&!loadError&&<Button type="link" className="lab-refresh" onClick={refresh}>Refresh laboratory</Button>}</main>
      </div>
    </div>
    {editing&&store.requests.find(r=>r.id===editing.requestId)&&<DiagnosticsResultModal key={`${editing.requestId}-${editing.reportId||'new'}`} request={store.requests.find(r=>r.id===editing.requestId)!} report={store.reports.find(r=>r.id===editing.reportId)} store={store} onCancel={()=>setEditing(null)} onSave={saveResult}/>}
  </ConfigProvider></LaboratoryModeContext.Provider>;
}
function Dashboard({store,onNavigate,onRequest}:{store:DiagnosticStore;onNavigate:(page:DCPage)=>void;onRequest:(r:DiagnosticRequest)=>void}) {
  const pending=store.requests.filter(r=>r.status==='Requested').sort((a,b)=>b.requestedAt.localeCompare(a.requestedAt));
  const chart=[{label:'Requested',value:pending.length},{label:'Collected',value:store.requests.filter(r=>r.status==='Collected').length},{label:'Result Entered',value:store.requests.filter(r=>r.status==='Result entered').length},{label:'Verified',value:store.requests.filter(r=>r.status==='Verified').length},{label:'Completed',value:store.requests.filter(r=>r.status==='Completed').length}];
  const max=Math.max(1,...chart.map(c=>c.value));
  return <><Metrics six items={[
    {label:'Total Investigations',value:store.requests.length,sub:'All investigation requests'},
    {label:'Pending Requests',value:pending.length,sub:'Awaiting collection'},
    {label:'Samples Collected',value:store.requests.filter(r=>r.collectedAt).length,sub:'Collection recorded'},
    {label:'In Progress',value:store.requests.filter(r=>r.status==='Collected'||r.status==='Result entered').length,sub:'Results being prepared'},
    {label:'Pending Verification',value:store.reports.filter(r=>r.status==='Pending verification').length,sub:'Reports awaiting review'},
    {label:'Completed Investigations',value:store.requests.filter(r=>r.status==='Completed').length,sub:'Reports released'},
  ]}/><div className="dc-grid-2"><section className="dc-card"><div className="dc-card-head"><div><h2>Investigation Status Overview</h2><p>Current workload from the saved preview records</p></div></div><div className="dc-card-body"><div className="dc-chart">{chart.map(c=><div className="dc-bar-wrap" key={c.label}><span className="dc-bar-num">{c.value}</span><div className="dc-bar" style={{height:Math.max(4,Math.round(c.value/max*158))}}/><span className="dc-bar-label">{c.label}</span></div>)}</div></div></section><section className="dc-ai-card"><div className="dc-ai-head"><h3>AI Lab Assistant</h3><span className="dc-preview-pill">Preview</span></div><div className="dc-ai-greeting">Your laboratory records, ready for review.</div><p className="dc-ai-sub">Compare saved results, prepare report drafts and move reports through review and approval.</p><div className="dc-ai-grid">{['Analyze Results','Compare Results','Prepare Draft','Review Reports'].map(label=><button className="dc-ai-btn" key={label} onClick={()=>onNavigate('ai-assistant')}><RobotOutlined/>{label}</button>)}</div><Button type="primary" block onClick={()=>onNavigate('ai-assistant')}>Open AI Lab Assistant</Button></section></div><section className="dc-card"><div className="dc-card-head"><div><h2>Pending Investigation Requests</h2><p>Requests awaiting sample collection</p></div><Button type="link" onClick={()=>onNavigate('investigation-requests')}>View All</Button></div><div className="dc-card-body"><div className="dc-table-wrap"><Table rowKey="id" dataSource={pending} pagination={false} scroll={{x:760}} locale={{emptyText:emptyTable}} columns={[{title:'Order ID',dataIndex:'id'},{title:'Patient Name',dataIndex:'patientName'},{title:'Investigation',dataIndex:'investigation'},{title:'Requested By',dataIndex:'doctor'},{title:'Requested At',dataIndex:'requestedAt',render:v=>formatDate(v,true)},{title:'Status',dataIndex:'status',render:v=><StatusBadge status={v}/>} ]}/></div></div></section></>;
}
function RequestsList({kind,store,onCollect,onEdit,onReport}:{kind:'investigation-requests'|'result-entry'|'backdate-alerts';store:DiagnosticStore;onCollect:(r:DiagnosticRequest)=>void;onEdit:(r:DiagnosticRequest)=>void;onReport:(id:string)=>void}) {
  const [search,setSearch]=useState('');const [date,setDate]=useState<Dayjs|null>(null);const [status,setStatus]=useState('All statuses');const [page,setPage]=useState(1);
  const backdates=store.reports.filter(r=>r.previous);
  const rows=store.requests.filter(r=>(kind!=='backdate-alerts'||backdates.some(b=>b.requestId===r.id))&&(kind!=='result-entry'||!!r.collectedAt)).sort((a,b)=>b.requestedAt.localeCompare(a.requestedAt));
  const filtered=rows.filter(r=>`${r.id} ${r.patientId} ${r.patientName} ${r.investigation}`.toLowerCase().includes(search.toLowerCase())&&(!date||dayjs(r.requestedAt).isSame(date,'day'))&&(status==='All statuses'||r.status===status));
  const metrics=kind==='backdate-alerts'?[
    {label:'Total Backdate Alerts',value:backdates.length},
    {label:'Awaiting Review',value:backdates.filter(r=>r.status==='Pending verification'||r.status==='Pending approval').length},
    {label:'Drafts / Corrections Pending',value:backdates.filter(r=>r.status==='Draft'||r.status==='Correction required').length},
  ]:kind==='result-entry'?[
    {label:'Results Entered Today',value:store.reports.filter(r=>dayjs(r.createdAt).isSame(dayjs(),'day')).length},
    {label:'Awaiting Result',value:rows.filter(r=>r.status==='Collected').length},
    {label:'Verified Reports',value:store.reports.filter(r=>!!r.verifiedBy).length},
    {label:'Backdate Alerts',value:backdates.length},
  ]:[{label:'Total Requests',value:rows.length},{label:'Pending Collection',value:rows.filter(r=>r.status==='Requested').length},{label:'In Progress',value:rows.filter(r=>r.status==='Collected'||r.status==='Result entered'||r.status==='Verified').length},{label:'Completed',value:rows.filter(r=>r.status==='Completed').length}];
  const columns:ColumnsType<DiagnosticRequest>=[
    {title:'Request No',dataIndex:'id',width:125,render:v=><strong>{v}</strong>},
    {title:'Requested Date',dataIndex:'requestedAt',width:150,render:v=>formatDate(v,true)},
    {title:'Patient ID',dataIndex:'patientId',width:110},{title:'Patient Name',dataIndex:'patientName',width:140},
    {title:'Age / Sex',width:100,render:(_,r)=>`${r.age} / ${r.sex}`},{title:'Investigation',dataIndex:'investigation',width:195},
    {title:'Sample',dataIndex:'sample',width:80},{title:'Doctor',dataIndex:'doctor',width:115},{title:'Source',dataIndex:'source',width:80},
    {title:'Status',dataIndex:'status',width:125,render:v=><StatusBadge status={v}/>},
    ...(kind==='backdate-alerts'?[{title:'Previous Date / Reason',key:'previous',width:220,render:(_:unknown,r:DiagnosticRequest)=>{const p=backdates.find(b=>b.requestId===r.id)!.previous!;return <div className="dc-table-identity"><strong>{formatDate(p.date)}</strong><small>{p.reason}</small></div>;}}]:[]),
    {title:'Action',key:'action',width:140,fixed:'right',render:(_,r)=>{const report=store.reports.find(p=>p.requestId===r.id);return r.status==='Requested'?<Button size="small" type="primary" onClick={()=>onCollect(r)}>Collect sample</Button>:report?<Button size="small" onClick={()=>onReport(report.id)}>View report</Button>:<Button size="small" type="primary" onClick={()=>onEdit(r)}>Add Result</Button>; }},
  ];
  return <><Metrics items={metrics}/><div className="dc-card"><div className="dc-card-body"><div className="dc-toolbar"><Input prefix={<SearchOutlined/>} allowClear aria-label="Search investigation requests" placeholder="Search order, patient ID, patient name or investigation…" value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}}/><DatePicker inputReadOnly placement="bottomLeft" value={date} aria-label="Filter requested date" onChange={d=>{setDate(d);setPage(1);}} placeholder="Requested date"/><Select showSearch optionFilterProp="label" aria-label="Filter request status" value={status} onChange={v=>{setStatus(v);setPage(1);}} options={(kind==='result-entry'?['All statuses','Collected','Result entered','Verified','Completed']:['All statuses','Requested','Collected','Result entered','Verified','Completed']).map(v=>({value:v,label:v}))}/>{(search||date||status!=='All statuses')&&<Button type="link" onClick={()=>{setSearch('');setDate(null);setStatus('All statuses');setPage(1);}}>Clear</Button>}</div><div className="dc-table-wrap"><Table rowKey="id" columns={columns} dataSource={filtered} scroll={{x:kind==='backdate-alerts'?1640:1420}} locale={{emptyText:emptyTable}} pagination={{current:page,onChange:setPage,pageSize:12,showSizeChanger:false,showTotal:(total,range)=>total?`Showing ${range[0]}–${range[1]} of ${total} results · 12 per page`:'0 results'}}/></div></div></div></>;
}

