import {useMasterCatalog} from '../../shared/api/masterCatalog';
import React,{useState} from 'react';
import {App,AutoComplete,Button,Checkbox,Col,DatePicker,Form,Input,InputNumber,Row,Select,Upload} from 'antd';
import {UploadOutlined} from '@ant-design/icons';
import dayjs from 'dayjs';
import {FormPage,FormSection,SuccessDialog,useSave} from '../../shared/ui';
import {toOptions,useReference} from '../reference/api';
import {patientsApi} from './api';
import type {Address,DirectoryPatient,PatientRegistration,RegistrationInput} from './types';

const salutations=toOptions(['Mr','Mrs','Ms','Master','Baby','Dr']);
export const genders=toOptions(['Male','Female','Other']);
const payments=toOptions(['Cash','Card','UPI','Insurance']);
const marital=toOptions(['Single','Married','Divorced','Widowed']);
const bloodGroups=toOptions(['A+','A−','B+','B−','AB+','AB−','O+','O−']);
const registrationTypes=toOptions(['New','Revisit','Emergency']);
const states=toOptions(['Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal','Andaman and Nicobar Islands','Chandigarh','Dadra and Nagar Haveli and Daman and Diu','Delhi','Jammu and Kashmir','Ladakh','Lakshadweep','Puducherry']);
const defaultReferralTypes=toOptions(['Self','Doctor','Hospital','Medical camp','Campaign','Other']);
const insurances=toOptions(['None','Private insurance','Government scheme','Corporate']);
const nationalities=toOptions(['Indian','Other']);
const religions=toOptions(['Hindu','Muslim','Christian','Sikh','Jain','Buddhist','Other','Prefer not to say']);
export const mobileRule={pattern:/^[6-9]\d{9}$/,message:'Enter a valid 10-digit mobile number'};

const ageFromDob=(dob:dayjs.Dayjs)=>{const y=dayjs().diff(dob,'year');const m=dayjs().diff(dob.add(y,'year'),'month');return `${y}Y ${m}M`};
const yearsFromAge=(age?:string)=>{const n=parseInt(age??'',10);return Number.isFinite(n)?n:NaN};
const quarter={xs:24,sm:12,lg:6};

type Values=Omit<RegistrationInput,'age'|'dob'|'visitDate'|'communication'|'permanent'|'photo'>&{dob?:dayjs.Dayjs;visitDate?:dayjs.Dayjs;age?:string;communication?:Address;permanent?:Address};
type Props={mode?:'full'|'quick'|'edit';initial?:PatientRegistration;onViewProfile:(p:DirectoryPatient)=>void;onBackToList:(p:DirectoryPatient)=>void;onUpdated?:(p:DirectoryPatient)=>void};

/** New Patient Registration, Quick Registration (OP visit + patient details only) and Edit Patient. */
export default function PatientRegistrationForm({mode='full',initial,onViewProfile,onBackToList,onUpdated}:Props){const referralNames=useMasterCatalog('referrals');const catalog=useMasterCatalog('referralTypes');const referralTypes=catalog.configured?catalog.records.map(r=>({value:String(r.data.Name),label:String(r.data.Name)})):defaultReferralTypes;
 const {message}=App.useApp();const {doctors,departments}=useReference();const {saving,run}=useSave();
 const [form]=Form.useForm<Values>();const [photo,setPhoto]=useState<string|undefined>(initial?.photo);const [saved,setSaved]=useState<DirectoryPatient|null>(null);
 const editing=mode==='edit'&&!!initial;const full=mode!=='quick';
 const opVisit=Form.useWatch('opVisit',form);const same=Form.useWatch('sameAddress',form);const dob=Form.useWatch('dob',form);
 const initialValues:Partial<Values>=editing?{...initial,dob:initial.dob?dayjs(initial.dob):undefined,visitDate:undefined,age:initial.dob?ageFromDob(dayjs(initial.dob)):String(initial.age)}:{opVisit:true,visitDate:dayjs(),payment:'Cash',registrationType:'New',nationality:'Indian',sameAddress:false};

 async function save(v:Values){
  const communication=v.communication??{};
  const input:RegistrationInput={...v,opVisit:editing?initial!.opVisit:!!v.opVisit,age:v.dob?dayjs().diff(v.dob,'year'):yearsFromAge(v.age),photo,dob:v.dob?.format('YYYY-MM-DD'),visitDate:v.opVisit&&!editing?v.visitDate?.format('YYYY-MM-DD'):undefined,communication,permanent:v.sameAddress?communication:(v.permanent??{}),sameAddress:!!v.sameAddress,registrationType:v.registrationType??'New'};
  if(!input.opVisit){delete input.consultant;delete input.department;delete input.purpose;delete input.fee;delete input.payment}
  if(editing){const p=await run(()=>patientsApi.update(initial!.id,input),'The changes could not be saved. Your entries are retained. Please retry.');if(p){message.success('Patient details updated.');onUpdated?.(p)}return}
  const p=await run(()=>patientsApi.create(input),'The registration could not be saved. Your entries are retained. Please retry.');if(p)setSaved(p);
 }
 const off=(kind:'communication'|'permanent')=>kind==='permanent'&&same;

 return <FormPage form={form} initialValues={initialValues} onFinish={save} actions={<><Button onClick={()=>{form.resetFields();setPhoto(initial?.photo)}}>Clear</Button><Button className="pr-dark" htmlType="submit" loading={saving}>Save</Button></>}>
  <SuccessDialog open={!!saved} title="Patient registered successfully!" subtitle="The patient record has been saved." details={saved?[['Patient ID',saved.id],['Status','Registered']]:[]} secondary={{label:'View patient profile',onClick:()=>saved&&onViewProfile(saved)}} primary={{label:'Back to patient list',onClick:()=>saved&&onBackToList(saved)}}/>
  {!editing&&<FormSection title="OP Visit Registration">
   <Form.Item name="opVisit" valuePropName="checked" className="pr-check"><Checkbox>Register this OP visit and issue a token on Save</Checkbox></Form.Item>
   {opVisit!==false&&<Row gutter={14}>
    <Col {...quarter}><Form.Item name="consultant" label="Consultant"><Select showSearch optionFilterProp="label" placeholder="Select consultant" options={toOptions(doctors)}/></Form.Item></Col>
    <Col {...quarter}><Form.Item name="department" label="Department"><Select showSearch optionFilterProp="label" placeholder="Select department" options={toOptions(departments)}/></Form.Item></Col>
    <Col {...quarter}><Form.Item name="visitDate" label="Visit date"><DatePicker inputReadOnly placement="bottomLeft" format="DD / MM / YYYY" disabledDate={d=>d.isBefore(dayjs(),'day')}/></Form.Item></Col>
    <Col {...quarter}><Form.Item name="purpose" label="Purpose"><Input placeholder="Reason for visit"/></Form.Item></Col>
    <Col {...quarter}><Form.Item name="fee" label="Consultation fee"><InputNumber min={0} prefix="₹" placeholder="0.00" precision={2}/></Form.Item></Col>
    <Col {...quarter}><Form.Item name="payment" label="Payment"><Select showSearch optionFilterProp="label" options={payments}/></Form.Item></Col>
   </Row>}
   <p className="pr-hint">Uncheck for advance patient registration without an OP visit. The visit can be created later.</p>
  </FormSection>}
  <FormSection title="Patient Details">
   <Row gutter={14}>
    <Col {...quarter}><Form.Item name="salutation" label="Salutation"><Select showSearch optionFilterProp="label" placeholder="Select salutation" options={salutations}/></Form.Item></Col>
    <Col {...quarter}><Form.Item name="firstName" label="First Name" rules={[{required:true,whitespace:true,message:'Enter the first name'}]}><Input placeholder="Enter first name"/></Form.Item></Col>
    <Col {...quarter}><Form.Item name="lastName" label="Last Name"><Input placeholder="Enter last name"/></Form.Item></Col>
    <Col {...quarter}><Form.Item label="Patient Photo"><Upload accept=".jpg,.jpeg,.png" showUploadList={false} beforeUpload={file=>{if(file.size>500*1024){message.error('Choose a JPG or PNG photo smaller than 500 KB.');return Upload.LIST_IGNORE}const r=new FileReader();r.onload=()=>setPhoto(String(r.result));r.readAsDataURL(file);return false}}><button type="button" className="pr-photo">{photo?<img src={photo} alt="Patient photo preview"/>:<><UploadOutlined aria-hidden="true"/> Upload photo</>}</button></Upload></Form.Item></Col>
    <Col {...quarter}><Form.Item name="dob" label="Date of Birth"><DatePicker inputReadOnly placement="bottomLeft" format="DD / MM / YYYY" placeholder="DD / MM / YYYY" disabledDate={d=>d.isAfter(dayjs(),'day')} onChange={d=>form.setFieldValue('age',d?ageFromDob(d):undefined)}/></Form.Item></Col>
    <Col {...quarter}><Form.Item name="age" label="Age (Years/Months)" rules={[{validator:(_,v)=>dob||Number.isFinite(yearsFromAge(v))&&yearsFromAge(v)>=0&&yearsFromAge(v)<=130?Promise.resolve():Promise.reject(new Error('Enter date of birth or age'))}]}><Input placeholder="Years, Months" disabled={!!dob}/></Form.Item></Col>
    <Col {...quarter}><Form.Item name="gender" label="Gender" rules={[{required:true,message:'Select gender'}]}><Select showSearch optionFilterProp="label" placeholder="Select gender" options={genders}/></Form.Item></Col>
    <Col {...quarter}><Form.Item name="mobile" label="Mobile" rules={[{required:true,message:'Enter the mobile number'},mobileRule]}><Input placeholder="Enter mobile" inputMode="numeric" maxLength={10}/></Form.Item></Col>
    <Col {...quarter}><Form.Item name="altMobile" label="Alternate Mobile" rules={[mobileRule]}><Input placeholder="Enter alternate mobile" inputMode="numeric" maxLength={10}/></Form.Item></Col>
    <Col {...quarter}><Form.Item name="email" label="Email" rules={[{type:'email',message:'Enter a valid email'}]}><Input placeholder="Enter email"/></Form.Item></Col>
    <Col {...quarter}><Form.Item name="maritalStatus" label="Marital Status"><Select showSearch optionFilterProp="label" placeholder="Select marital status" options={marital}/></Form.Item></Col>
    <Col {...quarter}><Form.Item name="fatherName" label="Father’s Name"><Input placeholder="Enter father’s name"/></Form.Item></Col>
    <Col {...quarter}><Form.Item name="spouseName" label="Spouse Name"><Input placeholder="Enter spouse name"/></Form.Item></Col>
    <Col {...quarter}><Form.Item name="motherName" label="Mother’s Name"><Input placeholder="Enter mother’s name"/></Form.Item></Col>
    <Col {...quarter}><Form.Item name="bloodGroup" label="Blood Group"><Select showSearch optionFilterProp="label" placeholder="Select blood group" options={bloodGroups}/></Form.Item></Col>
    <Col {...quarter}><Form.Item name="registrationType" label="Registration Type"><Select showSearch optionFilterProp="label" options={registrationTypes}/></Form.Item></Col>
   </Row>
  </FormSection>
  {full&&<>
   <FormSection title="Address Detail">
    <Row gutter={14}>{(['communication','permanent'] as const).map(kind=><Col xs={24} lg={12} key={kind}><div className="pr-address"><h3>{kind==='communication'?'Communication Address':'Permanent Address'}</h3>
     <Form.Item name={[kind,'line']} label="Address line"><Input placeholder="Enter full address" disabled={off(kind)}/></Form.Item>
     <Form.Item name={[kind,'area']} label="Area"><Input placeholder="Enter area" disabled={off(kind)}/></Form.Item>
     <Form.Item name={[kind,'city']} label="City"><Input placeholder="Enter city" disabled={off(kind)}/></Form.Item>
     <Form.Item name={[kind,'pincode']} label="Pincode" rules={[{pattern:/^\d{6}$/,message:'Enter a 6-digit pincode'}]}><Input placeholder="Enter pincode" inputMode="numeric" maxLength={6} disabled={off(kind)}/></Form.Item>
     <Form.Item name={[kind,'state']} label="State"><Select optionFilterProp="label" placeholder="Select state" options={states} showSearch disabled={off(kind)}/></Form.Item>
    </div></Col>)}</Row>
    <Form.Item name="sameAddress" valuePropName="checked" className="pr-check"><Checkbox onChange={e=>{if(e.target.checked)form.setFieldValue('permanent',form.getFieldValue('communication'))}}>Permanent address is the same as communication address</Checkbox></Form.Item>
   </FormSection>
   <FormSection title="Additional Details"><Form.Item name="notes" label="Notes"><Input.TextArea rows={2} placeholder="Any additional patient details"/></Form.Item></FormSection>
   <FormSection title="Referral Detail">
    <Row gutter={14}>
     <Col {...quarter}><Form.Item name="referralType" label="Referral Type"><Select showSearch optionFilterProp="label" placeholder="Select referral type" options={referralTypes}/></Form.Item></Col>
     <Col {...quarter}><Form.Item name="referralName" label="Referral Name"><AutoComplete placeholder="Select or enter referral name" options={referralNames.records.map(r=>({value:String(r.data.Name)}))} filterOption={(input,option)=>String(option?.value).toLowerCase().includes(input.toLowerCase())}/></Form.Item></Col>
     <Col xs={24} lg={6}><Form.Item name="referralDetails" label="Referral Details"><Input placeholder="Source, clinic, campaign or referring person"/></Form.Item></Col>
    </Row>
    <p className="pr-hint">Referral type can also identify the patient acquisition source, such as a campaign or recommendation.</p>
   </FormSection>
   <FormSection title="Insurance Details"><Row gutter={14}>
    <Col {...quarter}><Form.Item name="insurance" label="Insurance"><Select showSearch optionFilterProp="label" placeholder="Select insurance" options={insurances}/></Form.Item></Col>
    <Col {...quarter}><Form.Item name="policyNumber" label="Policy Number"><Input placeholder="Enter policy number"/></Form.Item></Col>
   </Row></FormSection>
   <FormSection title="Extra Details"><Row gutter={14}>
    <Col {...quarter}><Form.Item name="nationality" label="Nationality"><Select showSearch optionFilterProp="label" options={nationalities}/></Form.Item></Col>
    <Col {...quarter}><Form.Item name="religion" label="Religion"><Select showSearch optionFilterProp="label" placeholder="Select religion" options={religions}/></Form.Item></Col>
    <Col {...quarter}><Form.Item name="governmentId" label="Government ID"><Input placeholder="Aadhaar, PAN or other ID"/></Form.Item></Col>
   </Row></FormSection>
  </>}
 </FormPage>
}


