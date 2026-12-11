import React,{useState} from 'react';
import {Button,Col,DatePicker,Form,Input,Row,Select} from 'antd';
import dayjs from 'dayjs';
import {FormPage,FormSection,SuccessDialog,useSave} from '../../shared/ui';
import {dateTimeDash} from '../../shared/lib/format';
import {usePatientOptions} from '../patients/usePatientOptions';
import {counsellingApi} from './api';
import {sessionLabels,type CounsellingRecord,type CounsellingSessionType} from './types';

type Values={patientId:string;session:CounsellingSessionType;sessionAt:dayjs.Dayjs;notes:string};
const sessionOptions=(Object.keys(sessionLabels) as CounsellingSessionType[]).map(k=>({value:k,label:sessionLabels[k].long}));

/** Add Counselling Session. The counsellor is the signed-in user. */
export default function CounsellingForm({counsellor,onList,onPatient}:{counsellor:string;onList:()=>void;onPatient:(id:string)=>void}){
 const patientOptions=usePatientOptions();const {saving,run}=useSave();
 const [form]=Form.useForm<Values>();const [saved,setSaved]=useState<CounsellingRecord|null>(null);
 async function save(v:Values){
  const r=await run(()=>counsellingApi.create({patientId:v.patientId,session:v.session,sessionAt:v.sessionAt.format('YYYY-MM-DDTHH:mm'),notes:v.notes.trim(),counsellor}),'The counselling session could not be saved. Please retry.');
  if(r)setSaved(r);
 }
 return <FormPage form={form} initialValues={{session:'PRE',sessionAt:dayjs()}} onFinish={save} actions={<><Button onClick={onList}>Cancel</Button><Button className="pr-dark" htmlType="submit" loading={saving}>Save</Button></>}>
  <FormSection title="Counselling Patient">
   <Row gutter={14}>
    <Col xs={24} lg={8}><Form.Item name="patientId" label="Patient" rules={[{required:true,message:'Select a patient'}]}><Select showSearch optionFilterProp="label" placeholder="-- select patient --" options={patientOptions}/></Form.Item></Col>
    <Col xs={24} sm={12} lg={8}><Form.Item name="session" label="Session"><Select showSearch optionFilterProp="label" options={sessionOptions}/></Form.Item></Col>
    <Col xs={24} sm={12} lg={8}><Form.Item name="sessionAt" label="Date & Time" rules={[{required:true,message:'Select the session date and time'},{validator:(_,v:dayjs.Dayjs|undefined)=>!v||!v.isAfter(dayjs().add(1,'day'))?Promise.resolve():Promise.reject(new Error('Record sessions that have taken place'))}]}><DatePicker inputReadOnly placement="bottomLeft" showTime={{format:'hh:mm A'}} format="DD/MM/YYYY hh:mm A"/></Form.Item></Col>
    <Col span={24}><Form.Item name="notes" label="Notes" rules={[{required:true,whitespace:true,message:'Enter counselling notes'},{max:2000,message:'Keep notes under 2000 characters'}]}><Input.TextArea rows={3} placeholder="Enter counselling notes"/></Form.Item></Col>
   </Row>
  </FormSection>
  <SuccessDialog open={!!saved} title="Counselling session saved!" subtitle={saved?`The session for ${saved.patientName} has been recorded.`:''} details={saved?[['Session',sessionLabels[saved.session].long],['Date',dateTimeDash(saved.sessionAt)],['Counsellor',saved.counsellor]]:[]} secondary={{label:'View patient profile',onClick:()=>saved&&onPatient(saved.patientId)}} primary={{label:'Back to counselling records',onClick:onList}}/>
 </FormPage>
}
