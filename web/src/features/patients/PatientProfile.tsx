import React from 'react';
import {Button,Checkbox,Dropdown,Spin} from 'antd';
import {EllipsisOutlined} from '@ant-design/icons';
import dayjs from 'dayjs';
import {DataGrid,FormSection,type Column} from '../../shared/ui';
import {useResource} from '../../shared/hooks/useResource';
import {dash,dateDash,dateShort} from '../../shared/lib/format';
import {patientsApi} from './api';
import type {Address,PatientDetail,PatientVisit} from './types';

function Field({label,value}:{label:string;value:React.ReactNode}){return <div className="pp-field"><span>{label}:</span><strong>{value}</strong></div>}

export function PatientSummary({detail:{patient,registration}}:{detail:PatientDetail}){
 return <div className="pp-summary">
  <div><span>Patient ID</span><strong>{patient.id}</strong></div>
  <div><span>Patient name</span><strong>{patient.name}</strong></div>
  <div><span>Registration date</span><strong>{dateShort(registration.createdAt.slice(0,10))}</strong></div>
  <div><span>Status</span><strong>{patient.admission?'Admitted':'Active'}</strong></div>
 </div>
}

function AddressBox({title,address}:{title:string;address:Address}){
 return <div className="pp-address"><h3>{title}</h3>{([['Address line',address.line],['Area',address.area],['City',address.city],['Pincode',address.pincode],['State',address.state]] as const).map(([l,v])=><Field key={l} label={l} value={dash(v)}/>)}</div>
}

/** Loads a patient and renders `children` with the result, with loading and not-found states. */
function WithPatient({patientId,children}:{patientId:string;children:(d:PatientDetail)=>React.ReactNode}){
 const {data,loading,error}=useResource(()=>patientsApi.get(patientId),[patientId]);
 if(error)return <div className="pm-empty"><h3>Patient not available</h3><p>{error.message}</p></div>;
 if(!data)return <div className="pp-loading"><Spin spinning={loading}/></div>;
 return <>{children(data)}</>;
}

export function PatientProfileView({patientId}:{patientId:string}){
 return <WithPatient patientId={patientId}>{d=>{const {patient,registration:r}=d;
  const age=r.dob?(()=>{const y=dayjs().diff(r.dob,'year');const m=dayjs().diff(dayjs(r.dob).add(y,'year'),'month');return m?`${y} years ${m} months`:`${y} years`})():`${r.age} years`;
  return <div className="pp-page">
   <PatientSummary detail={d}/>
   <FormSection title="Patient Details"><div className="pp-grid">
    <Field label="Salutation" value={dash(r.salutation)}/><Field label="First Name" value={dash(r.firstName)}/><Field label="Last Name" value={dash(r.lastName)}/><Field label="Patient Photo" value={r.photo?<img className="pp-photo" src={r.photo} alt={`Photo of ${patient.name}`}/>:'Not on file'}/>
    <Field label="Date of Birth" value={r.dob?dayjs(r.dob).format('DD / MM / YYYY'):'—'}/><Field label="Age (Years / Months)" value={age}/><Field label="Gender" value={dash(r.gender)}/><Field label="Mobile" value={dash(r.mobile||patient.mobile)}/>
    <Field label="Alternate Mobile" value={dash(r.altMobile)}/><Field label="Email" value={dash(r.email)}/><Field label="Marital Status" value={dash(r.maritalStatus)}/><Field label="Father’s Name" value={dash(r.fatherName)}/>
    <Field label="Spouse’s Name" value={dash(r.spouseName)}/><Field label="Mother’s Name" value={dash(r.motherName)}/><Field label="Blood Group" value={dash(r.bloodGroup)}/><Field label="Registration Type" value={dash(r.registrationType)}/>
   </div></FormSection>
   <FormSection title="Address Detail">
    <div className="pp-addresses"><AddressBox title="Communication Address" address={r.communication}/><AddressBox title="Permanent Address" address={r.sameAddress?r.communication:r.permanent}/></div>
    <Checkbox className="pp-same" checked={r.sameAddress} disabled>Permanent address is the same as communication address</Checkbox>
   </FormSection>
   <FormSection title="Additional Details"><div className="pp-grid single"><Field label="Notes" value={r.notes||'No additional notes recorded.'}/></div></FormSection>
   <FormSection title="Referral Detail"><div className="pp-grid three"><Field label="Referral Type" value={dash(r.referralType)}/><Field label="Referral Name" value={dash(r.referralName)}/><Field label="Referral Details" value={dash(r.referralDetails)}/></div><p className="pr-hint">Referral type can also identify the patient acquisition source, such as a campaign or recommendation.</p></FormSection>
   <FormSection title="Insurance Details"><div className="pp-grid two"><Field label="Insurance" value={r.insurance&&r.insurance!=='None'?r.insurance:'No'}/><Field label="Policy Number" value={dash(r.policyNumber)}/></div></FormSection>
   <FormSection title="Extra Details"><div className="pp-grid three"><Field label="Nationality" value={dash(r.nationality)}/><Field label="Religion" value={dash(r.religion)}/><Field label="Government ID" value={r.governmentId||'Not provided'}/></div></FormSection>
  </div>}}</WithPatient>
}

export function VisitHistoryView({clinicalAccess=true,patientId,onOpenVisit,onInpatient,onConsultations}:{clinicalAccess?:boolean;patientId:string;onOpenVisit:(encounterId:string)=>void;onInpatient?:(admissionId:string)=>void;onConsultations:()=>void}){
 const visits=useResource(()=>patientsApi.visits(patientId),[patientId]);
 const columns:Column<PatientVisit>[]=[
  {key:'date',title:'Date',render:v=>dateDash(v.date)},{key:'number',title:'Visit Number'},{key:'doctor',title:'Doctor Name'},{key:'purpose',title:'Purpose'},{key:'caseSheet',title:'Case Sheet'},{key:'status',title:'Status'},
  {key:'action',title:'Action',className:'pl-actions',render:v=>clinicalAccess?<Dropdown trigger={['click']} placement="bottomRight" menu={{items:[{key:'open',label:v.kind==='IP'?'View admission':v.open?'Open consultation':'View consultation'},{key:'history',label:'Consultation history'}],onClick:({key})=>key==='open'?(v.kind==='IP'?onInpatient?.(v.key):onOpenVisit(v.key)):onConsultations()}}><Button type="text" size="small" aria-label={`Actions for visit ${v.number}`} icon={<EllipsisOutlined aria-hidden="true"/>}/></Dropdown>:null},
 ];
 return <WithPatient patientId={patientId}>{d=><div className="pp-page">
  <PatientSummary detail={d}/>
  <div className="pp-visits"><DataGrid columns={columns} rows={visits.data??[]} rowKey={v=>v.key} loading={visits.loading} tableClassName="pp-visit-table" empty={{title:'No visits recorded',description:'No visits have been recorded for this patient yet.'}}/></div>
 </div>}</WithPatient>
}
