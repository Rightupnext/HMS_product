import { useState } from 'react';
import { Alert, App, Button, Checkbox, DatePicker, Form, Input, Modal, Select } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { DiagnosticReport, DiagnosticRequest, DiagnosticStore, DiagnosticValue, PreviousRecord } from './diagnosticsData';

export type ResultSubmission = { values: DiagnosticValue[]; remark: string; notes:string; date: string; resultChecked: boolean; previous?: PreviousRecord };
type ResultForm = { results: DiagnosticValue[]; remark: string; notes:string; reportDate: Dayjs; checked: boolean; doctor: string; previousDate?: Dayjs; sample: string; reason: string };
export default function DiagnosticsResultModal({ request, report, store, onCancel, onSave }: {
  request: DiagnosticRequest; report?: DiagnosticReport; store: DiagnosticStore;
  onCancel: () => void; onSave: (data: ResultSubmission) => boolean|Promise<boolean>;
}) {
  const [form] = Form.useForm<ResultForm>();
  const { message } = App.useApp();
  const [previousEnabled, setPreviousEnabled] = useState(!!report?.previous);
  const [dirty, setDirty] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const reportDate = Form.useWatch('reportDate', form) as Dayjs | undefined;
  const backdated = !!reportDate && reportDate.isBefore(dayjs(), 'day') && (!report || reportDate.format('YYYY-MM-DD') !== report.date);
  const hasPrevious = previousEnabled || backdated;
  const initial: ResultForm = {
    results: report?.values.map(v => ({ ...v })) ?? [{ parameter: request.investigation, value: '', unit: '', reference: '' }],
    remark: report?.remark ?? '', notes:report?.notes??'', reportDate: dayjs(report?.date), checked: report?.resultChecked ?? false,
    doctor: report?.previous?.doctor ?? request.doctor, previousDate: report?.previous ? dayjs(report.previous.date) : undefined,
    sample: report?.previous?.sample ?? request.sample, reason: report?.previous?.reason ?? '',
  };
  const close = () => dirty ? setConfirmClose(true) : onCancel();
  function fetchPrevious() {
    const earlier = store.reports.filter(r => {
      const other = store.requests.find(q => q.id === r.requestId);
      return r.id !== report?.id && r.status === 'Released' && r.date < (reportDate ?? dayjs()).format('YYYY-MM-DD') &&
        other?.patientId === request.patientId && other.investigation === request.investigation;
    }).sort((a,b) => b.date.localeCompare(a.date))[0];
    if (!earlier) { message.info('No earlier released report exists for this patient and investigation.'); return; }
    const source = store.requests.find(r => r.id === earlier.requestId)!;
    setPreviousEnabled(true); setDirty(true);
    form.setFieldsValue({ previousDate: dayjs(earlier.date), doctor: source.doctor, sample: source.sample, reason: `Linked previous report ${earlier.id}` });
    message.success(`Linked ${earlier.id}. Current result values were preserved.`);
  }
  async function submit(values: ResultForm) {
    const previous: PreviousRecord | undefined = hasPrevious ? {
      patientId: request.patientId, investigation: request.investigation, doctor: values.doctor,
      date: values.previousDate!.format('YYYY-MM-DD'), sample: values.sample.trim(), reason: values.reason.trim(),
    } : undefined;
    const saved = await onSave({ values: values.results.map(v => ({ parameter: v.parameter.trim(), value: v.value.trim(), unit: v.unit?.trim() || '—', reference: v.reference?.trim() || 'Not supplied' })),
      remark: values.remark?.trim() || '', notes:values.notes?.trim()||'', date: values.reportDate.format('YYYY-MM-DD'), resultChecked: !!values.checked, previous });
    if (saved) { setDirty(false); onCancel(); }
  }
  return <>
    <Modal className="dc-modal dc-result-modal" open title={report ? `Edit Result · ${report.id}` : 'Add Result'} width={1040} onCancel={close}
      footer={<div className="dc-dialog-actions"><Button onClick={close}>Cancel</Button><Button type="primary" onClick={() => form.submit()}>Save result</Button></div>}>
      <div className="dc-modal-info dc-order-strip">{[
        ['Order No', request.id], ['Patient', request.patientName], ['Investigation', request.investigation], ['Sample', request.sample], ['Doctor', request.doctor],
      ].map(([label,value]) => <div className="dc-modal-info-item" key={label}><label>{label}</label><span>{value}</span></div>)}</div>
      {report?.status === 'Correction required' && <Alert type="warning" showIcon title="Correction requested" description={report.reviewRemarks} />}
      <Form form={form} layout="vertical" initialValues={initial} onFinish={submit} onValuesChange={() => setDirty(true)} requiredMark={false}>
        <h3 className="dc-section-title">Result Entry</h3>
        <Form.List name="results">{fields => fields.map((field,index) => <div className="dc-entry-value-grid" key={field.key}>
          <Form.Item name={[field.name,'parameter']} hidden rules={[{required:true,whitespace:true}]}><Input /></Form.Item>
          <Form.Item name={[field.name,'value']} label={<span className="dc-required">{fields.length > 1 ? initial.results[index]?.parameter : 'Result'}</span>} rules={[{required:true,whitespace:true,message:'Enter a result.'}]}><Input aria-label={`Result ${index+1}`} placeholder="Enter result" maxLength={500} /></Form.Item>
          <Form.Item name={[field.name,'unit']} label="Unit"><Input aria-label={`Unit ${index+1}`} placeholder="Enter unit" maxLength={60}/></Form.Item>
          <Form.Item name={[field.name,'reference']} label="Reference Range"><Input aria-label={`Reference range ${index+1}`} placeholder="Enter source reference range" maxLength={150}/></Form.Item>
          {index === 0 ? <Form.Item name="remark" label="Remark"><Input aria-label="Result remark" placeholder="Enter remark" maxLength={1500}/></Form.Item> : <div/>}
        </div>)}</Form.List>
        <div className="dc-entry-value-grid">
          <Form.Item name="reportDate" label={<span className="dc-required">Report Date</span>} rules={[{required:true,message:'Choose a report date.'},{validator:(_,v: Dayjs) => !v || !v.isAfter(dayjs(),'day') ? Promise.resolve() : Promise.reject(new Error('Report date cannot be in the future.'))}]}>
            <DatePicker inputReadOnly placement="bottomLeft" aria-label="Report date" format="DD/MM/YYYY" disabledDate={d => d.isAfter(dayjs(),'day')}/>
          </Form.Item>
          <Form.Item name="checked" label="Verify Result" valuePropName="checked"><Checkbox>Mark as checked</Checkbox></Form.Item>
        </div>
        <Form.Item name="notes" label="Report Notes"><Input.TextArea aria-label="Laboratory report notes" rows={2} maxLength={4000} placeholder="Enter report notes"/></Form.Item><p className="dc-form-help">Result checks are recorded separately from report verification and approval.</p>
        <div className="dc-section-title-row"><h3 className="dc-section-title">Previous-Date Laboratory Record</h3><Button type="link" onClick={fetchPrevious}>Fetch previous record</Button></div>
        <Checkbox className="dc-previous-toggle" checked={hasPrevious} disabled={backdated} onChange={e => { setPreviousEnabled(e.target.checked); setDirty(true); }}>Record a previous-date entry{backdated ? ' · required for backdated results' : ' (optional)'}</Checkbox>
        <div className="dc-entry-previous-grid">
          <Form.Item label="Patient"><Select showSearch optionFilterProp="label" aria-label="Previous record patient" value={request.patientId} disabled options={[{value:request.patientId,label:`${request.patientName} (${request.patientId})`}]}/></Form.Item>
          <Form.Item label="Investigation"><Select showSearch optionFilterProp="label" aria-label="Previous record investigation" value={request.investigation} disabled options={[{value:request.investigation,label:request.investigation}]}/></Form.Item>
          <Form.Item name="doctor" label="Referring Doctor" rules={[{required:hasPrevious,message:'Select a doctor.'}]}><Select showSearch optionFilterProp="label" aria-label="Previous record doctor" disabled={!hasPrevious} options={[...new Set([request.doctor,'Dr. Rajesh','Dr. Priya','Dr. Kumar','Dr. Meena'])].map(v => ({value:v,label:v}))}/></Form.Item>
          <Form.Item name="previousDate" label="Report / Sample Date" rules={[{required:hasPrevious,message:'Choose the previous date.'},{validator:(_,v: Dayjs) => !hasPrevious || !v || !v.isAfter(reportDate ?? dayjs(),'day') ? Promise.resolve() : Promise.reject(new Error('Previous date must be on or before the report date.'))}]}><DatePicker inputReadOnly placement="bottomLeft" aria-label="Previous sample date" disabled={!hasPrevious} format="DD/MM/YYYY" placeholder="dd/mm/yyyy" disabledDate={d => d.isAfter(reportDate ?? dayjs(),'day')}/></Form.Item>
          <Form.Item name="sample" label="Sample Type" rules={[{required:hasPrevious,whitespace:true,message:'Enter a sample type.'}]}><Input aria-label="Previous sample type" disabled={!hasPrevious} maxLength={100}/></Form.Item>
          <Form.Item className="dc-backdate-reason" name="reason" label="Reason for Backdate" rules={[{required:hasPrevious,whitespace:true,message:'Enter a reason for the previous-date entry.'}]}><Input aria-label="Reason for backdate" disabled={!hasPrevious} placeholder="Why is this being entered for a previous date?" maxLength={1500}/></Form.Item>
        </div>
      </Form>
    </Modal>
    <Modal open={confirmClose} title="Discard unsaved result?" onCancel={() => setConfirmClose(false)} onOk={onCancel} okText="Discard changes" cancelText="Keep editing"><p>Your unsaved result changes will be discarded.</p></Modal>
  </>;
}
