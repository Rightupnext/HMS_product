import {useMasterCatalog} from '../../shared/api/masterCatalog';
import React,{useState} from 'react';
import {App,AutoComplete,Button,Checkbox,Col,DatePicker,Form,Input,InputNumber,Row,Select} from 'antd';
import {DeleteOutlined} from '@ant-design/icons';
import dayjs from 'dayjs';
import {FormPage,FormSection,SuccessDialog,requiredMark,useSave} from '../../shared/ui';
import {money} from '../../shared/lib/format';
import {toOptions,useReference} from '../reference/api';
import {usePatientOptions} from '../patients/usePatientOptions';
import {opVisitsApi} from './api';
import type {FeeItem,OpVisitCreated} from './types';

type Values={patientId:string;consultant?:string;department?:string;speciality?:string;visitDate:dayjs.Dayjs;purpose?:string;visitType?:string;grade?:string;paymentMode?:string;caseId?:string;packagePatient?:boolean;packageName?:string;notes?:string;referralType?:string;referredBy?:string;referralDetail?:string};
const feeItems=toOptions(['Consultation fee','Registration fee','Review consultation fee','Procedure fee']);
const fifth={xs:24,sm:12,lg:5};

export default function OpRegistrationForm({onList,onPatient}:{onList:()=>void;onPatient:(id:string,target:'profile'|'visits')=>void}){
 const {message}=App.useApp();const {doctors,departments}=useReference();const patientOptions=usePatientOptions();const {saving,run}=useSave();
 const referralNames=useMasterCatalog('referrals');const referralCatalog=useMasterCatalog('referralTypes');const [form]=Form.useForm<Values>();const [feeForm]=Form.useForm<FeeItem>();
 const [fees,setFees]=useState<FeeItem[]>([]);const [saved,setSaved]=useState<OpVisitCreated|null>(null);
 const packagePatient=Form.useWatch('packagePatient',form);
 async function save({visitDate,...v}:Values){
  const created=await run(()=>opVisitsApi.create({...v,packageName:v.packagePatient?v.packageName:undefined,date:visitDate.format('YYYY-MM-DD'),fees}),'The OP registration could not be saved. Your entries are retained. Please retry.');
  if(created)setSaved(created);
 }
 return <>
  <FormPage form={form} initialValues={{visitDate:dayjs(),visitType:'Out Patient',grade:'GENERAL',paymentMode:'Direct'}} onFinish={save} actions={<><Button onClick={()=>{form.resetFields();feeForm.resetFields();setFees([])}}>Clear</Button><Button className="pr-dark" htmlType="submit" loading={saving}>Save</Button></>}>
   <FormSection title="Visit Details">
    <Row gutter={14}>
     <Col {...fifth}><Form.Item name="patientId" label="Patient" rules={[{required:true,message:'Select a patient'}]}><Select showSearch placeholder="Select patient" options={patientOptions} optionFilterProp="label"/></Form.Item></Col>
     <Col {...fifth}><Form.Item name="consultant" label="Consultant"><Select showSearch optionFilterProp="label" placeholder="Select consultant" options={toOptions(doctors)}/></Form.Item></Col>
     <Col {...fifth}><Form.Item name="department" label="Department"><Select showSearch optionFilterProp="label" placeholder="Select department" options={toOptions(departments)}/></Form.Item></Col>
     <Col {...fifth}><Form.Item name="speciality" label="Speciality"><Input placeholder="e.g. Diabetology"/></Form.Item></Col>
     <Col xs={24} sm={12} lg={4}><Form.Item name="visitDate" label="Visit Date" rules={[{required:true,message:'Select the visit date'}]}><DatePicker inputReadOnly placement="bottomLeft" format="DD / MM / YYYY" disabledDate={d=>d.isBefore(dayjs(),'day')}/></Form.Item></Col>
     <Col {...fifth}><Form.Item name="purpose" label="Purpose"><Input placeholder="Reason for visit"/></Form.Item></Col>
     <Col {...fifth}><Form.Item name="visitType" label="Visit Type"><Select showSearch optionFilterProp="label" options={toOptions(['Out Patient','Follow-up','Emergency'])}/></Form.Item></Col>
     <Col {...fifth}><Form.Item name="grade" label="Grade"><Select showSearch optionFilterProp="label" options={toOptions(['GENERAL','STAFF','VIP'])}/></Form.Item></Col>
     <Col {...fifth}><Form.Item name="paymentMode" label="Mode of Payment"><Select showSearch optionFilterProp="label" options={toOptions(['Direct','Insurance','Corporate','Package'])}/></Form.Item></Col>
     <Col xs={24} sm={12} lg={4}><Form.Item name="caseId" label="Case ID"><Input placeholder="Claim / File reference"/></Form.Item></Col>
     <Col {...fifth}><Form.Item name="packagePatient" label="Package Patient" valuePropName="checked"><Checkbox>Yes</Checkbox></Form.Item></Col>
     <Col {...fifth}><Form.Item name="packageName" label="Package Name" rules={[{required:!!packagePatient,whitespace:true,message:'Enter the package name'}]}><Input placeholder="Enter package name" disabled={!packagePatient}/></Form.Item></Col>
    </Row>
    <p className="pr-hint">Visit number and the day’s token number are generated automatically when you save.</p>
   </FormSection>
   <FormSection title="Additional Details"><Form.Item name="notes" label="Notes"><Input placeholder="Any additional visit details"/></Form.Item></FormSection>
   <FormSection title="Referral Detail">
    <Row gutter={14}>
     <Col xs={24} sm={12} lg={8}><Form.Item name="referralType" label="Referral Type"><Select showSearch optionFilterProp="label" placeholder="Select source" options={referralCatalog.configured?referralCatalog.records.map(r=>({value:String(r.data.Name),label:String(r.data.Name)})):toOptions(['Self','Doctor','Hospital','Medical camp','Campaign','Other'])}/></Form.Item></Col>
     <Col xs={24} sm={12} lg={8}><Form.Item name="referredBy" label="Referred by Name"><AutoComplete placeholder="Select referral" options={[...toOptions(doctors),...referralNames.records.map(r=>({value:String(r.data.Name),label:String(r.data.Name)}))]} filterOption={(input,o)=>String(o?.value).toLowerCase().includes(input.toLowerCase())}/></Form.Item></Col>
     <Col xs={24} lg={8}><Form.Item name="referralDetail" label="Detail"><Input placeholder="Referral details"/></Form.Item></Col>
    </Row>
   </FormSection>
  </FormPage>
  <FormSection title="Registration Fees Detail">
   <Form form={feeForm} layout="vertical" className="pr-form op-fee-form" requiredMark={requiredMark} initialValues={{amount:300,mode:'Cash',earnedAmount:0}} onFinish={f=>{setFees(xs=>[...xs,{...f,earnedAmount:f.earnedAmount??0}]);feeForm.resetFields();message.success('Fee detail added.')}}>
    <Row gutter={14}>
     <Col {...fifth}><Form.Item name="item" label="Item Name" rules={[{required:true,message:'Select a fee item'}]}><Select showSearch optionFilterProp="label" placeholder="Select consultation fee" options={feeItems}/></Form.Item></Col>
     <Col {...fifth}><Form.Item name="amount" label="Amount" rules={[{required:true,message:'Enter the amount'}]}><InputNumber min={0} prefix="₹" precision={2}/></Form.Item></Col>
     <Col {...fifth}><Form.Item name="mode" label="Mode of Payment"><Select showSearch optionFilterProp="label" options={toOptions(['Cash','Card','UPI'])}/></Form.Item></Col>
     <Col {...fifth}><Form.Item name="earnedDoctor" label="Earned Doctor"><Select showSearch optionFilterProp="label" allowClear placeholder="Select doctor" options={toOptions(doctors)}/></Form.Item></Col>
     <Col xs={24} sm={12} lg={4}><Form.Item name="earnedAmount" label="Earned Doctor Amount"><InputNumber min={0} prefix="₹" precision={2}/></Form.Item></Col>
    </Row>
    <Button className="op-fee-button" htmlType="submit">Save fee detail</Button>
   </Form>
   {fees.length>0&&<div className="pl-table-wrap op-fee-table"><table className="pl-table"><thead><tr><th>Item Name</th><th>Amount</th><th>Mode of Payment</th><th>Earned Doctor</th><th>Earned Doctor Amount</th><th className="pl-actions"><span className="sr-only">Remove</span></th></tr></thead><tbody>{fees.map((f,i)=><tr key={i}><td>{f.item}</td><td>{money(f.amount)}</td><td>{f.mode}</td><td>{f.earnedDoctor??'—'}</td><td>{money(f.earnedAmount??0)}</td><td className="pl-actions"><Button type="text" size="small" aria-label={`Remove ${f.item}`} icon={<DeleteOutlined aria-hidden="true"/>} onClick={()=>setFees(xs=>xs.filter((_,j)=>j!==i))}/></td></tr>)}<tr className="op-fee-total"><td>Total</td><td>{money(fees.reduce((t,f)=>t+f.amount,0))}</td><td colSpan={4}/></tr></tbody></table></div>}
  </FormSection>
  <SuccessDialog open={!!saved} title="OP visit registered successfully!" subtitle={saved?`The OP visit for ${saved.patientName} has been saved.`:''} details={saved?[['Visit ID',saved.id],['Token Number',saved.token],['Status','Registered']]:[]} secondary={{label:'View visit history',onClick:()=>saved&&onPatient(saved.patientId,'visits')}} primary={{label:'Back to OP list',onClick:onList}}/>
 </>
}


