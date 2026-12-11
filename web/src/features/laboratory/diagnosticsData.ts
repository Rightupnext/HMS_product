import { reportPDF } from './laboratoryRecords';

export type RequestStatus = 'Requested' | 'Collected' | 'Result entered' | 'Verified' | 'Completed';
export type ReportStatus = 'Draft' | 'Pending verification' | 'Pending approval' | 'Released' | 'Correction required';
export type DiagnosticValue = { parameter: string; value: string; unit: string; reference: string };
export type PreviousRecord = { patientId: string; investigation: string; doctor: string; date: string; sample: string; reason: string };
export type DiagnosticRequest = {
  id: string; requestedAt: string; patientId: string; patientName: string; age: number; sex: string;
  mobile: string; investigation: string; sample: string; doctor: string; source: 'DOCTOR' | 'NURSE';
  status: RequestStatus; collectedAt?: string; revision?:number; encounterId?:string; documentDate?:string; testDate?:string; testTime?:string; indication?:string; notes?:string; priority?:'Routine'|'Urgent';
};
export type DiagnosticReport = {
  id: string; requestId: string; date: string; values: DiagnosticValue[]; remark: string; notes: string;
  resultChecked: boolean; status: ReportStatus; version: number; previous?: PreviousRecord;
  reviewChecks: string[]; reviewRemarks: string; approvalRemarks: string;
  verifiedBy?: string; verifiedAt?: string; approvedBy?: string; releasedAt?: string;
  createdAt: string; printedAt?: string; revision?:number; sample?:boolean; audit: { action: string; actor: string; at: string; note?: string }[];
};
export type DiagnosticStore = { version: 1; requests: DiagnosticRequest[]; reports: DiagnosticReport[];capabilities?:{verify:boolean;approve:boolean} };
export const REVIEW_CHECKS = [
  'Patient and investigation details verified',
  'Result values checked against source records',
  'Units and reference ranges checked',
  'Missing or abnormal values reviewed',
  'Report draft and summary reviewed',
];
export const STORAGE_KEY = 'prems.diagnostics-workstation.v1';

const patients = [
  ['L26000010','P26000047','Saranya',28,'Female','Ankle Brachial Index (ABI)','Bedside','Dr. Rajesh','NURSE','Requested','16:01'],
  ['L26000007','P26000042','Anitha C',35,'Female','Blood Glucose','Blood','Dr. Priya','DOCTOR','Requested','14:50'],
  ['L26000004','P26000039','Chandra V',76,'Female','Renal Function Test','Blood','Dr. Kumar','DOCTOR','Requested','12:55'],
  ['L26000001','P26000038','Krishna M',68,'Male','Serum Electrolytes','Blood','Dr. Rajesh','DOCTOR','Requested','09:15'],
  ['L26000009','P26000044','Selvaraj S',60,'Male','Complete Blood Count','Blood','Dr. Meena','DOCTOR','Collected','15:45'],
  ['L26000006','P26000041','Punitha R',56,'Female','Thyroid Profile','Blood','Dr. Meena','DOCTOR','Collected','14:10'],
  ['L26000003','P26000045','Nagarajan K',74,'Male','Liver Function Test','Blood','Dr. Priya','DOCTOR','Collected','11:30'],
  ['L26000008','P26000043','Gopalakrishnan E',52,'Male','Lipid Profile','Blood','Dr. Kumar','DOCTOR','Collected','15:20'],
  ['L26000005','P26000040','Vijayakrishnan',47,'Male','Urine Routine','Urine','Dr. Rajesh','NURSE','Collected','13:35'],
  ['L26000002','P26000037','Kalai C',69,'Female','Haemoglobin','Blood','Dr. Meena','DOCTOR','Collected','10:45'],
] as const;
const cbc = (hb: string, wbc: string, platelets: string): DiagnosticValue[] => [
  { parameter: 'Hemoglobin', value: hb, unit: 'g/dL', reference: 'See source laboratory interval' },
  { parameter: 'WBC Count', value: wbc, unit: '/µL', reference: 'See source laboratory interval' },
  { parameter: 'Platelet Count', value: platelets, unit: '/µL', reference: 'See source laboratory interval' },
];
export function initialDiagnostics(): DiagnosticStore {
  const requests: DiagnosticRequest[] = patients.map(([id, patientId, patientName, age, sex, investigation, sample, doctor, source, status, time]) => ({
    id, patientId, patientName, age, sex, investigation, sample, doctor, source, status,
    mobile: 'Not supplied', requestedAt: `2026-10-23T${time}:00`,
    ...(status === 'Collected' ? { collectedAt: `2026-10-23T${time}:00` } : {}),
  }));
  requests.push(
    { ...requests[0], id: 'L26000012', investigation: 'X-Ray Chest PA', sample: 'Imaging', status: 'Completed', requestedAt: '2026-10-23T16:11:00', collectedAt: '2026-10-23T16:30:00' },
    { id: 'LAB-1001', patientId: 'PAT-1001', patientName: 'Arun Kumar', age: 41, sex: 'Male', mobile: 'Not supplied', investigation: 'Complete Blood Count', sample: 'Blood', doctor: 'Dr. Rajesh', source: 'DOCTOR', status: 'Result entered', requestedAt: '2026-10-26T10:00:00', collectedAt: '2026-10-26T10:30:00' },
    { id: 'LAB-0991', patientId: 'PAT-1001', patientName: 'Arun Kumar', age: 41, sex: 'Male', mobile: 'Not supplied', investigation: 'Complete Blood Count', sample: 'Blood', doctor: 'Dr. Rajesh', source: 'DOCTOR', status: 'Completed', requestedAt: '2026-10-15T10:00:00', collectedAt: '2026-10-15T10:30:00' },
  );
  const base = { remark: '', notes: 'Sample diagnostic report for design preview.', resultChecked: false, version: 1, reviewChecks: [], reviewRemarks: '', approvalRemarks: '', audit: [] };
  return { version: 1, requests, reports: [
    { ...base, id: 'RPT-1001', requestId: 'LAB-1001', date: '2026-10-26', values: cbc('11.8','8,100','245,000'), status: 'Draft', createdAt: '2026-10-26T11:30:00', audit: [{ action: 'Draft created', actor: 'Lab Technician', at: '2026-10-26T11:30:00' }] },
    { ...base, id: 'RPT-0991', requestId: 'LAB-0991', date: '2026-10-15', values: cbc('12.5','7,200','250,000'), status: 'Released', resultChecked: true, reviewChecks: [...REVIEW_CHECKS], verifiedBy: 'Sample Verifier', verifiedAt: '2026-10-15T12:00:00', approvedBy: 'Sample Approver', releasedAt: '2026-10-15T12:30:00', createdAt: '2026-10-15T11:30:00' },
    { ...base, id: 'RPT-1012', requestId: 'L26000012', date: '2026-10-23', values: [{ parameter: 'X-Ray Chest PA', value: 'No acute abnormality detected', unit: '—', reference: 'Normal study (supplied example)' }], remark: 'No active cardiopulmonary disease identified.', status: 'Released', resultChecked: true, reviewChecks: [...REVIEW_CHECKS], verifiedBy: 'Sample Lab Supervisor', verifiedAt: '2026-10-23T16:40:00', approvedBy: 'Sample Approver', releasedAt: '2026-10-23T16:45:00', createdAt: '2026-10-23T16:35:00', previous: { patientId: 'P26000047', investigation: 'X-Ray Chest PA', doctor: 'Dr. Rajesh', date: '2026-10-15', sample: 'Imaging', reason: 'Historical record entered for previous visit' } },
  ] };
}

export function readDiagnostics(): DiagnosticStore {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') as DiagnosticStore | null;
    if (saved?.version === 1 && Array.isArray(saved.requests) && Array.isArray(saved.reports) &&
      saved.requests.every(r => typeof r.id === 'string' && typeof r.patientId === 'string' && typeof r.requestedAt === 'string') &&
      saved.reports.every(r => typeof r.id === 'string' && Array.isArray(r.values) && Array.isArray(r.audit) && Array.isArray(r.reviewChecks))) return saved;
  } catch { /* A fresh preview remains available if storage is unavailable. */ }
  return initialDiagnostics();
}
export function writeDiagnostics(store: DiagnosticStore) { localStorage.setItem(STORAGE_KEY, JSON.stringify(store)); }
export function previousReports(store: DiagnosticStore, report: DiagnosticReport) {
  const request = store.requests.find(r => r.id === report.requestId);
  if (!request) return [];
  return store.reports.filter(r => {
    const other = store.requests.find(q => q.id === r.requestId);
    return r.id !== report.id && r.date < report.date && r.status === 'Released' && other?.patientId === request.patientId && other.investigation === request.investigation;
  }).sort((a,b) => b.date.localeCompare(a.date));
}
export type ReportAction = 'submit' | 'verify' | 'approve' | 'correct';
export function transitionReport(report: DiagnosticReport, action: ReportAction, actor: string, remarks = '', checks: string[] = []): DiagnosticReport {
  const now = new Date().toISOString();
  const transitions: Record<ReportAction, { from: ReportStatus[]; to: ReportStatus; label: string }> = {
    submit: { from: ['Draft'], to: 'Pending verification', label: 'Submitted for verification' },
    verify: { from: ['Pending verification'], to: 'Pending approval', label: 'Verified and forwarded for approval' },
    approve: { from: ['Pending approval'], to: 'Released', label: 'Approved and released' },
    correct: { from: ['Pending verification','Pending approval'], to: 'Correction required', label: 'Returned for correction' },
  };
  const next = transitions[action];
  if (!next.from.includes(report.status)) throw new Error('This report has changed. Open its current workflow stage.');
  if (!report.values.length || report.values.some(v => !v.parameter.trim() || !v.value.trim())) throw new Error('Complete the result values before continuing.');
  if (action === 'verify' && !REVIEW_CHECKS.every(c => checks.includes(c))) throw new Error('Complete every review check before forwarding for approval.');
  if (action === 'correct' && !remarks.trim()) throw new Error('Enter correction instructions before returning the report.');
  return { ...report, status: next.to,
    ...(action === 'verify' ? { reviewChecks: [...checks], reviewRemarks: remarks.trim(), verifiedBy: actor, verifiedAt: now, resultChecked: true } : {}),
    ...(action === 'approve' ? { approvalRemarks: remarks.trim(), approvedBy: actor, releasedAt: now } : {}),
    ...(action === 'correct' ? { reviewRemarks: remarks.trim(), reviewChecks: [], verifiedBy: undefined, verifiedAt: undefined } : {}),
    audit: [...report.audit, { action: next.label, actor, at: now, note: remarks.trim() }],
  };
}
export function downloadDiagnosticPDF(report: DiagnosticReport, request: DiagnosticRequest) {
  if (report.status !== 'Released') throw new Error('Only released reports can be downloaded as final PDFs.');
  const pdf = reportPDF({ id: report.id, patientId: request.patientId, requestId: request.id, testId: request.investigation, date: report.date, sample: true,
    values: report.values.map(v => ({ test: v.parameter, value: v.value, unit: v.unit, reference: v.reference, flag: '' })) }, request.patientName,
    `${report.remark} | Approved by: ${report.approvedBy || 'Not recorded'} | Released: ${report.releasedAt || 'Not recorded'} | Version: ${report.version}`);
  const url = URL.createObjectURL(pdf); const link = document.createElement('a');
  link.href = url; link.download = `${report.id}.pdf`; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function printDiagnosticReport(report: DiagnosticReport, request: DiagnosticRequest) {
  if (report.status !== 'Released') throw new Error('Only released reports can be printed as final reports.');
  const escape = (s: string) => s.replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]!));
  const frame = document.createElement('iframe'); frame.title = 'Laboratory report print';
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0';
  frame.onload = () => { frame.contentWindow?.focus(); frame.contentWindow?.print(); };
  frame.srcdoc = `<!doctype html><html><head><title>${escape(report.id)}</title><style>body{font:13px Arial;color:#1c2b3a;padding:28px}h1{color:#1a6fb5}table{width:100%;border-collapse:collapse;margin:24px 0}th,td{padding:12px;border:1px solid #dae3eb;text-align:left}th{background:#ecf2f6}small{color:#758490}</style></head><body><h1>Dr. Prem's · Laboratory Report</h1><p>DEMONSTRATION RECORD — NOT A REAL PATIENT REPORT</p><h2>${escape(report.id)}</h2><p>${escape(request.patientName)} · ${escape(request.patientId)} · ${request.age} / ${escape(request.sex)}</p><p>${escape(request.investigation)} · ${escape(report.date)} · ${escape(request.doctor)}</p><table><thead><tr><th>Parameter</th><th>Result</th><th>Unit</th><th>Reference range</th></tr></thead><tbody>${report.values.map(v => `<tr><td>${escape(v.parameter)}</td><td>${escape(v.value)}</td><td>${escape(v.unit)}</td><td>${escape(v.reference)}</td></tr>`).join('')}</tbody></table><p>${escape(report.remark)}</p><p>${escape(report.notes)}</p><p>Approved by ${escape(report.approvedBy || 'Not recorded')} · Version ${report.version}</p><small>Released: ${escape(report.releasedAt || 'Not recorded')}</small></body></html>`;
  document.body.append(frame); setTimeout(() => frame.remove(), 60000);
}
