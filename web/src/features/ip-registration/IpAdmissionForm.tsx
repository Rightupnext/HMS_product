import React,{useMemo,useState} from 'react';
import {Button,Col,DatePicker,Form,Input,Row,Select} from 'antd';
import dayjs from 'dayjs';
import {FormPage,FormSection,SuccessDialog,useSave} from '../../shared/ui';
import {useResource} from '../../shared/hooks/useResource';
import {toOptions,useReference} from '../reference/api';
import {usePatientOptions} from '../patients/usePatientOptions';
import {ipApi} from './api';
import {useVacantBedOptions} from './BedDialogs';
import type {IpAdmissionCreated} from './types';

type Values={patientId:string;doctor?:string;bed:string;admittedAt:dayjs.Dayjs;reason?:string;details?:string};

export default function IpAdmissionForm({onList,onPatient}:{onList:()=>void;onPatient:(id:string)=>void}){
 const {doctors}=useReference();const {saving,run}=useSave();const [form]=Form.useForm<Values>();const [saved,setSaved]=useState<IpAdmissionCreated|null>(null);
 const admissions=useResource(()=>ipApi.list({}),[]);
 const admitted=useMemo(()=>new Set((admissions.data?.items??[]).filter(r=>r.status==='Admitted'||r.status==='Critical').map(r=>r.patientId)),[admissions.data]);
 const patientOptions=usePatientOptions(admitted);const beds=useVacantBedOptions();
 async function save(v:Values){const created=await run(()=>ipApi.admit({...v,admittedAt:v.admittedAt.format('YYYY-MM-DDTHH:mm')}),'The admission could not be saved. Please retry.');if(created)setSaved(created)}
 return <FormPage form={form} initialValues={{admittedAt:dayjs()}} onFinish={save} actions={<><Button onClick={()=>form.resetFields()}>Clear</Button><Button className="pr-dark" htmlType="submit" loading={saving}>Save</Button></>}>
  <FormSection title="Admission Details">
   <Row gutter={14}>
    <Col xs={24} sm={12} lg={6}><Form.Item name="patientId" label="Patient" rules={[{required:true,message:'Select a patient'}]}><Select showSearch optionFilterProp="label" placeholder="-- select patient --" options={patientOptions}/></Form.Item></Col>
    <Col xs={24} sm={12} lg={6}><Form.Item name="doctor" label="Admitting Doctor"><Select showSearch optionFilterProp="label" placeholder="-- select doctor --" options={toOptions(doctors)}/></Form.Item></Col>
    <Col xs={24} sm={12} lg={6}><Form.Item name="bed" label="Ward / Room / Bed" rules={[{required:true,message:'Select a vacant bed'}]}><Select showSearch optionFilterProp="label" placeholder="-- select vacant bed --" options={beds}/></Form.Item></Col>
    <Col xs={24} sm={12} lg={6}><Form.Item name="admittedAt" label="Admission Date & Time" rules={[{required:true,message:'Select the admission date and time'}]}><DatePicker inputReadOnly placement="bottomLeft" showTime={{format:'hh:mm A'}} format="DD/MM/YYYY hh:mm A"/></Form.Item></Col>
    <Col xs={24} lg={12}><Form.Item name="reason" label="Reason for Admission"><Input.TextArea rows={3} placeholder="Enter reason for admission"/></Form.Item></Col>
    <Col xs={24} lg={12}><Form.Item name="details" label="Additional Details"><Input.TextArea rows={3} placeholder="Any other admission notes"/></Form.Item></Col>
   </Row>
   <p className="pr-hint">Admitting a patient also opens an IP visit, so case sheets, lab orders and pharmacy bills stay linked to the same patient timeline.</p>
  </FormSection>
  <SuccessDialog open={!!saved} title="Patient admitted successfully!" subtitle="The admission record has been saved." details={saved?[['Admission No',saved.id],['Bed',`${saved.bedLabel} · ${saved.ward}`],['Status','Admitted']]:[]} secondary={{label:'View patient profile',onClick:()=>saved&&onPatient(saved.patientId)}} primary={{label:'Back to IP list',onClick:onList}}/>
 </FormPage>
}
