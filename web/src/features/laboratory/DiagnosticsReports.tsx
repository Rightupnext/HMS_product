import { useState } from 'react';
import { Alert, App, Button, Checkbox, DatePicker, Input, Select, Space, Table } from 'antd';
import { ArrowLeftOutlined, CheckCircleOutlined, DownloadOutlined, PrinterOutlined, SearchOutlined } from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import type { ColumnsType } from 'antd/es/table';
import { DiagnosticReport, DiagnosticRequest, DiagnosticStore, downloadDiagnosticPDF, printDiagnosticReport, ReportAction, REVIEW_CHECKS } from './diagnosticsData';
import { DetailsSection, emptyTable, formatDate, Metrics, StatusBadge, useLaboratoryMode } from './DiagnosticsUI';
import {downloadLaboratoryPDF} from './laboratoryApi';

export function ReportsList({ store, onOpen, onPrint }: { store:DiagnosticStore;onOpen:(id:string)=>void;onPrint:(id:string)=>void }) {
  const [search,setSearch] = useState(''); const [date,setDate] = useState<Dayjs|null>(null);
  const [status,setStatus] = useState('All statuses'); const [page,setPage] = useState(1);
  const rows = store.reports.map(report => ({...report, request:store.requests.find(r => r.id === report.requestId)!})).filter(r => r.request);
  const filtered = rows.filter(r => `${r.id} ${r.requestId} ${r.request.patientId} ${r.request.patientName} ${r.request.investigation}`.toLowerCase().includes(search.toLowerCase()) && (!date || r.date === date.format('YYYY-MM-DD')) && (status === 'All statuses' || r.status === status)).sort((a,b) => b.createdAt.localeCompare(a.createdAt));
  const columns:ColumnsType<typeof rows[number]> = [
    {title:'Report / Order No',key:'id',width:100,render:(_,r)=><div className="dc-table-identity"><button className="dc-text-link" onClick={()=>onOpen(r.id)}>{r.id}</button><small>{r.requestId}</small></div>},
    {title:'Requested',key:'date',width:110,render:(_,r)=>formatDate(r.request.requestedAt,true)},
    {title:'Patient',key:'patient',width:140,render:(_,r)=><div className="dc-table-identity"><strong>{r.request.patientName}</strong><small>{r.request.patientId} · {r.request.age} / {r.request.sex}</small></div>},
    {title:'Investigation',key:'test',width:150,render:(_,r)=>r.request.investigation},
    {title:'Sample',key:'sample',width:65,render:(_,r)=>r.request.sample},
    {title:'Doctor',key:'doctor',width:85,render:(_,r)=>r.request.doctor},
    {title:'Source',key:'source',width:55,render:(_,r)=>r.request.source},
    {title:'Status',dataIndex:'status',width:130,render:v=><StatusBadge status={v}/>},
    {title:'Action',key:'action',width:170,render:(_,r)=><Space size={10}><Button size="small" type="primary" onClick={()=>onOpen(r.id)}>Open report</Button><button className="dc-text-link" disabled={r.status!=='Released'} onClick={()=>onPrint(r.id)}>Print</button></Space>},
  ];
  return <>
    <Metrics items={[
      {label:'Reports Generated Today',value:rows.filter(r=>dayjs(r.createdAt).isSame(dayjs(),'day')).length},
      {label:'Reports Released',value:rows.filter(r=>r.status==='Released').length},
      {label:'Pending Release',value:rows.filter(r=>r.status!=='Released').length},
      {label:'Reports Printed Today',value:rows.filter(r=>r.printedAt && dayjs(r.printedAt).isSame(dayjs(),'day')).length},
    ]}/>
    <div className="dc-card"><div className="dc-card-body">
      <div className="dc-toolbar"><Input prefix={<SearchOutlined/>} allowClear aria-label="Search reports" placeholder="Search report, order, patient ID or patient name…" value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}}/><DatePicker inputReadOnly placement="bottomLeft" aria-label="Filter reports by date" placeholder="Report date" value={date} onChange={v=>{setDate(v);setPage(1);}}/><Select showSearch optionFilterProp="label" aria-label="Filter reports by status" value={status} onChange={v=>{setStatus(v);setPage(1);}} options={['All statuses','Draft','Pending verification','Pending approval','Released','Correction required'].map(v=>({value:v,label:v}))}/>{(search||date||status!=='All statuses')&&<Button type="link" onClick={()=>{setSearch('');setDate(null);setStatus('All statuses');setPage(1);}}>Clear</Button>}</div>
      <div className="dc-table-wrap"><Table rowKey="id" dataSource={filtered} columns={columns} scroll={{x:1120}} locale={{emptyText:emptyTable}} pagination={{current:page,onChange:setPage,pageSize:12,showSizeChanger:false,showTotal:(total,range)=>total?`Showing ${range[0]}–${range[1]} of ${total} reports`:'0 reports'}}/></div>
    </div></div>
  </>;
}
export function ReportDocument({report,request}:{report:DiagnosticReport;request:DiagnosticRequest}) {
  const {demo}=useLaboratoryMode();return <article className="dc-report-document">
    <div className="dc-document-brand"><span className="hms-brand" aria-label="HMS"><span className="hms-brand-mark">+</span><span className="hms-brand-text">HMS<small>Hospital Management</small></span></span><div><h2>Laboratory Investigation Report</h2><p>Department of Laboratory Diagnostics</p></div><StatusBadge status={report.status}/></div>
    <p className="dc-demo-watermark">Demonstration report · Sample patient data</p>
    <dl className="dc-detail-grid"><div><dt>Patient Name</dt><dd>{request.patientName}</dd></div><div><dt>Patient ID</dt><dd>{request.patientId}</dd></div><div><dt>Report ID</dt><dd>{report.id}</dd></div><div><dt>Report Date</dt><dd>{formatDate(report.date)}</dd></div><div><dt>Investigation</dt><dd>{request.investigation}</dd></div><div><dt>Requested Doctor</dt><dd>{request.doctor}</dd></div><div><dt>Age / Sex</dt><dd>{request.age} / {request.sex}</dd></div><div><dt>Sample Type</dt><dd>{request.sample}</dd></div></dl>
    <div className="dc-table-wrap"><Table rowKey="parameter" pagination={false} dataSource={report.values} scroll={{x:600}} columns={[{title:'Parameter',dataIndex:'parameter'},{title:'Result',dataIndex:'value',render:v=><strong>{v}</strong>},{title:'Unit',dataIndex:'unit'},{title:'Reference Range',dataIndex:'reference'}]}/></div>
    {report.remark&&<div className="dc-document-remark"><strong>Remark</strong><p>{report.remark}</p></div>}
    <p className="dc-form-help">{report.notes}</p>
    <dl className="dc-detail-grid dc-document-signoff"><div><dt>Verified By</dt><dd>{report.verifiedBy||'Pending verification'}</dd></div><div><dt>Approved By</dt><dd>{report.approvedBy||'Pending approval'}</dd></div><div><dt>Released At</dt><dd>{formatDate(report.releasedAt,true)}</dd></div><div><dt>Report Version</dt><dd>{report.version}.0 · {report.status==='Released'?'Final':'Draft'}</dd></div></dl>
  </article>;
}

export function PatientReportDetails({report,request,onBack,onWorkflow,onPrint}:{report:DiagnosticReport;request:DiagnosticRequest;onBack:()=>void;onWorkflow:()=>void;onPrint:()=>void}) {
  const {message}=App.useApp();
  const {demo}=useLaboratoryMode();async function download(){try{if(demo)downloadDiagnosticPDF(report,request);else await downloadLaboratoryPDF(report.id);}catch(e){message.error((e as Error).message);}}
  return <div className="dc-report-details"><div className="dc-content-actions"><Button icon={<ArrowLeftOutlined/>} onClick={onBack}>Back to reports</Button><StatusBadge status={report.status}/></div>
    <DetailsSection title="Patient Details" items={[
      ['Patient Name',request.patientName],['Patient ID',request.patientId],['Age / Sex',`${request.age} Years / ${request.sex}`],['Mobile Number',request.mobile],
      ['Order No',request.id],['Requested At',formatDate(request.requestedAt,true)],['Referring Doctor',request.doctor],['Source',request.source],
    ]}/>
    <DetailsSection title="Investigation Details" items={[
      ['Investigation',request.investigation],['Sample Type',request.sample],['Sample Collected',formatDate(request.collectedAt,true)],['Status',<StatusBadge status={report.status}/>],
      ['Report Date',formatDate(report.date)],['Requested By',request.source==='NURSE'?'Nurse':'Doctor'],['Verification',report.verifiedBy?'Verified':'Pending'],['Verified By',report.verifiedBy||'Not recorded'],
    ]}/>
    <DetailsSection title="Result Details"><div className="dc-table-wrap"><Table rowKey="parameter" dataSource={report.values} pagination={false} scroll={{x:600}} columns={[{title:'Result / Parameter',dataIndex:'parameter'},{title:'Value',dataIndex:'value'},{title:'Unit',dataIndex:'unit'},{title:'Reference Range',dataIndex:'reference'}]}/></div><dl className="dc-detail-grid dc-result-extra"><div><dt>Remark</dt><dd>{report.remark||'No remarks recorded'}</dd></div><div><dt>Verify Result</dt><dd>{report.resultChecked?<><CheckCircleOutlined/> Result checked</>:'Not checked'}</dd></div></dl></DetailsSection>
    <DetailsSection title="Report Notes"><p className="dc-detail-copy">{report.notes}</p></DetailsSection>
    <DetailsSection title="Previous-Date Laboratory Record" items={report.previous ? [
      ['Patient',`${request.patientName} (${report.previous.patientId})`],['Investigation',report.previous.investigation],['Referring Doctor',report.previous.doctor],['Report / Sample Date',formatDate(report.previous.date)],
      ['Sample Type',report.previous.sample],['Reason for Backdate',report.previous.reason],['Record Type','Previous-date entry'],['Created At',formatDate(report.createdAt,true)],
    ] : undefined}>{!report.previous&&<p className="dc-detail-copy">No previous-date record is linked to this report.</p>}</DetailsSection>
    {report.audit.length>0&&<DetailsSection title="Report Activity"><ol className="dc-audit-list">{report.audit.map((event,i)=><li key={i}><strong>{event.action}</strong><span>{event.actor} · {formatDate(event.at,true)}</span>{event.note&&<p>{event.note}</p>}</li>)}</ol></DetailsSection>}
    <div className="dc-page-actions"><Button onClick={onWorkflow}>{report.status==='Released'?'View released report':'Open report workflow'}</Button><Button icon={<PrinterOutlined/>} disabled={report.status!=='Released'} onClick={onPrint}>Print Report</Button><Button type="primary" icon={<DownloadOutlined/>} disabled={report.status!=='Released'} onClick={download}>Download PDF</Button></div>
  </div>;
}

export function ReportWorkflow({report,request,onAction,onEdit,onBack,onPrint}:{report:DiagnosticReport;request:DiagnosticRequest;onAction:(action:ReportAction,remarks?:string,checks?:string[])=>boolean|Promise<boolean>;onEdit:()=>void;onBack:()=>void;onPrint:()=>void}) {
  const [checks,setChecks]=useState<string[]>(report.reviewChecks); const [remarks,setRemarks]=useState('');
  const {message}=App.useApp(); const allChecked=REVIEW_CHECKS.every(c=>checks.includes(c));
  const stage=report.status;
  const heading=stage==='Pending verification'?'Report Review':stage==='Pending approval'?'Report Approval':stage==='Released'?'Diagnostic Report':'Diagnostic Report Draft';
  const {demo,canVerify,canApprove}=useLaboratoryMode();const finish=async(action:ReportAction)=>{if(await onAction(action,remarks,checks))setRemarks('');};
  return <div className="dc-workflow"><div className="dc-content-actions"><Button icon={<ArrowLeftOutlined/>} onClick={onBack}>Back to patient report</Button><span className="dc-step-label">{stage==='Draft'||stage==='Correction required'?'01 · Draft':stage==='Pending verification'?'02 · Review':stage==='Pending approval'?'03 · Approval':'04 · Released'}</span></div>
    <section className="dc-detail-section dc-workflow-panel"><div className="dc-workflow-heading"><h2>{heading} — {report.id}</h2><StatusBadge status={stage}/></div><p className="dc-detail-copy">{request.patientName} · {request.investigation} · {request.id}</p>
      {(stage==='Draft'||stage==='Correction required')&&<>
        {stage==='Correction required'&&<Alert type="warning" showIcon title="Returned for correction" description={report.reviewRemarks}/>}
        <ReportDocument report={report} request={request}/>
        <div className="dc-page-actions"><Button onClick={onEdit}>Edit result</Button><Button type="primary" disabled={stage==='Correction required'} onClick={()=>finish('submit')}>Send for Review</Button></div>
      </>}
      {stage==='Pending verification'&&<>
        {!canVerify&&<Alert type="info" showIcon title="Verification permission required" description="An authorised laboratory verifier must complete this review."/>}
        <p className="dc-form-help">Submitted by {report.audit.at(-1)?.actor||'Lab Technician'} · {formatDate(report.audit.at(-1)?.at,true)}</p>
        <details className="dc-source-preview"><summary>View source result and report draft</summary><ReportDocument report={report} request={request}/></details>
        <h3>Review Checklist</h3><div className="dc-review-checks">{REVIEW_CHECKS.map(c=><Checkbox key={c} checked={checks.includes(c)} onChange={e=>setChecks(e.target.checked?[...checks,c]:checks.filter(v=>v!==c))}>{c}</Checkbox>)}</div>
        <label className="dc-input-label" htmlFor="dc-review-remarks">Verification Remarks</label><Input.TextArea id="dc-review-remarks" rows={4} value={remarks} maxLength={2000} onChange={e=>setRemarks(e.target.value)} placeholder="Enter review findings or correction instructions…"/>
        <div className="dc-page-actions"><Button disabled={!canVerify} onClick={()=>finish('correct')}>Return for Correction</Button><Button type="primary" disabled={!allChecked||!canVerify} onClick={()=>finish('verify')}>Verify &amp; Forward for Approval</Button></div>
      </>}
      {stage==='Pending approval'&&<>
        {!canApprove&&<Alert type="info" showIcon title="Approval permission required" description="An authorised laboratory approver must approve and release this report."/>}
        <p className="dc-form-help">Verified by {report.verifiedBy} · {formatDate(report.verifiedAt,true)}</p>
        <dl className="dc-detail-grid dc-approval-summary"><div><dt>Patient</dt><dd>{request.patientName}</dd></div><div><dt>Investigation</dt><dd>{request.investigation}</dd></div><div><dt>Result Status</dt><dd>Verified</dd></div><div><dt>Report Version</dt><dd>{report.version}.0</dd></div></dl>
        <h3>Verification Summary</h3><p className="dc-detail-copy">All {REVIEW_CHECKS.length} review checks are complete. {report.reviewRemarks||'Result values and documentation have been reviewed. The report is awaiting final approval and release.'}</p>
        <details className="dc-source-preview"><summary>Review report before release</summary><ReportDocument report={report} request={request}/></details>
        <label className="dc-input-label" htmlFor="dc-approval-remarks">Approval Remarks</label><Input.TextArea id="dc-approval-remarks" rows={4} maxLength={2000} value={remarks} onChange={e=>setRemarks(e.target.value)} placeholder="Enter approval or correction remarks…"/>
        <div className="dc-page-actions"><Button disabled={!canApprove} onClick={()=>finish('correct')}>Return for Correction</Button><Button type="primary" disabled={!canApprove} onClick={()=>finish('approve')}>Approve &amp; Release Report</Button></div>
      </>}
      {stage==='Released'&&<><ReportDocument report={report} request={request}/><div className="dc-page-actions"><Button icon={<PrinterOutlined/>} onClick={onPrint}>Print Report</Button><Button type="primary" icon={<DownloadOutlined/>} onClick={async()=>{try{if(demo)downloadDiagnosticPDF(report,request);else await downloadLaboratoryPDF(report.id);}catch(e){message.error((e as Error).message);}}}>Download PDF</Button></div></>}
    </section>
  </div>;
}
