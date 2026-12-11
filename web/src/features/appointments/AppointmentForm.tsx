import React,{useState} from 'react';
import {Button,Col,DatePicker,Form,Input,Row,Select,Spin} from 'antd';
import dayjs from 'dayjs';
import {FormPage,FormSection,SuccessDialog,useSave} from '../../shared/ui';
import {useResource} from '../../shared/hooks/useResource';
import {slot as slotLabel} from '../../shared/lib/format';
import {toOptions,useReference} from '../reference/api';
import {usePatientOptions} from '../patients/usePatientOptions';
import {appointmentsApi} from './api';
import type {AppointmentPrefill,AppointmentRow} from './types';

type Values={patientId:string;doctor:string;slot:dayjs.Dayjs;reason?:string};
const quarter={xs:24,sm:12,lg:6};

/** Book Appointment, or Reschedule Appointment when `appointmentId` is given. */
export default function AppointmentForm({appointmentId,prefill,onList,onPatient}:{appointmentId?:string;prefill?:AppointmentPrefill;onList:()=>void;onPatient:(id:string)=>void}){
 const existing=useResource(()=>appointmentId?appointmentsApi.get(appointmentId):Promise.resolve(undefined),[appointmentId]);
 if(appointmentId&&existing.error)return <div className="pm-empty"><h3>Appointment not found</h3><p>Choose an appointment to reschedule from the appointment list.</p><Button className="pr-dark" onClick={onList}>Back to appointment list</Button></div>;
 if(appointmentId&&!existing.data)return <div className="pp-loading"><Spin/></div>;
 return <AppointmentFormInner row={existing.data} prefill={prefill} onList={onList} onPatient={onPatient}/>;
}

function AppointmentFormInner({row,prefill,onList,onPatient}:{row?:AppointmentRow;prefill?:AppointmentPrefill;onList:()=>void;onPatient:(id:string)=>void}){
 const {doctors}=useReference();const patientOptions=usePatientOptions();const {saving,run}=useSave();
 const [form]=Form.useForm<Values>();const [saved,setSaved]=useState<AppointmentRow|null>(null);
 const rescheduling=!!row;
 const initialValues:Partial<Values>=row?{patientId:row.patientId,doctor:row.doctor,slot:dayjs(row.slot),reason:row.reason==='—'?undefined:row.reason}:{...prefill,slot:dayjs().add(1,'hour').startOf('hour')};
 async function save(v:Values){
  const slot=v.slot.format('YYYY-MM-DDTHH:mm');
  const result=await run(()=>row?appointmentsApi.reschedule(row.id,{doctor:v.doctor,slot,reason:v.reason}):appointmentsApi.book({patientId:v.patientId,doctor:v.doctor,slot,reason:v.reason,followUpId:prefill?.followUpId}),'The appointment could not be saved. Please retry.');
  if(result)setSaved(result);
 }
 return <FormPage form={form} initialValues={initialValues} onFinish={save} actions={<><Button onClick={onList}>Cancel</Button><Button className="pr-dark" htmlType="submit" loading={saving}>{rescheduling?'Reschedule':'Book Appointment'}</Button></>}>
  <FormSection title="Appointment Details">
   <Row gutter={14}>
    <Col {...quarter}><Form.Item name="patientId" label="Patient" rules={[{required:true,message:'Select a patient'}]}><Select showSearch optionFilterProp="label" placeholder="-- select patient --" options={patientOptions} disabled={rescheduling}/></Form.Item></Col>
    <Col {...quarter}><Form.Item name="doctor" label="Doctor" rules={[{required:true,message:'Select a doctor'}]}><Select showSearch optionFilterProp="label" placeholder="-- select doctor --" options={toOptions(doctors)}/></Form.Item></Col>
    <Col {...quarter}><Form.Item name="slot" label="Slot (date & time)" rules={[{required:true,message:'Select the appointment slot'},{validator:(_,v:dayjs.Dayjs|undefined)=>!v||v.isAfter(dayjs())?Promise.resolve():Promise.reject(new Error('Choose a future slot'))}]}><DatePicker inputReadOnly placement="bottomLeft" showTime={{format:'hh:mm A',minuteStep:5}} format="DD/MM/YYYY hh:mm A" disabledDate={d=>d.isBefore(dayjs(),'day')}/></Form.Item></Col>
    <Col {...quarter}><Form.Item name="reason" label="Reason"><Input placeholder="Reason for appointment"/></Form.Item></Col>
   </Row>
   {prefill?.followUpId&&<p className="pr-hint">Booking this appointment marks the follow-up as scheduled.</p>}
  </FormSection>
  <SuccessDialog open={!!saved} title={rescheduling?'Appointment rescheduled successfully!':'Appointment booked successfully!'} subtitle="The appointment record has been saved." details={saved?[['Appointment No',saved.id],['Slot',slotLabel(saved.slot)],['Status',rescheduling?'Rescheduled':'Booked']]:[]} secondary={{label:'View patient profile',onClick:()=>saved&&onPatient(saved.patientId)}} primary={{label:'Back to appointment list',onClick:onList}}/>
 </FormPage>
}
