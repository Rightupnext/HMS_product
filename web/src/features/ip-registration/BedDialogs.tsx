import React,{useMemo} from 'react';
import {Alert,App,Button,Col,Form,Input,Row,Select} from 'antd';
import {ActionDialog,DialogActions,requiredMark,useSave} from '../../shared/ui';
import {useResource} from '../../shared/hooks/useResource';
import {bedsApi,ipApi} from './api';
import type {Bed,IpAdmissionRow} from './types';

const patientOption=(r:IpAdmissionRow)=>({value:r.id,label:`${r.patientName} · ${r.patientId} · ${r.bedLabel}`});

/** Vacant beds grouped by ward, for selects. */
export function useVacantBedOptions(){
 const {data}=useResource(()=>bedsApi.vacant(),[]);
 return useMemo(()=>{const groups=new Map<string,Bed[]>();for(const b of data??[])groups.set(b.ward,[...(groups.get(b.ward)??[]),b]);
  return [...groups].map(([ward,beds])=>({label:ward,title:ward,options:beds.map(b=>({value:b.id,label:`${b.room} · ${b.bed} · ${b.type}`}))}))},[data]);
}

export function TransferDialog({active,initialId,initialBed,onClose,onDone}:{active:IpAdmissionRow[];initialId?:string;initialBed?:string;onClose:()=>void;onDone:(msg:string)=>void}){
 const [form]=Form.useForm<{id:string;bed:string}>();const beds=useVacantBedOptions();const {saving,run}=useSave();
 async function save(v:{id:string;bed:string}){const r=active.find(x=>x.id===v.id)!;const label=beds.flatMap(g=>g.options).find(o=>o.value===v.bed)?.label.split(' · ').slice(0,2).join(' · ')??v.bed;
  if(await run(async()=>{await ipApi.transfer(v.id,v.bed);return true},'The transfer could not be saved.'))onDone(`${r.patientName} moved from ${r.bedLabel} to ${label}.`)}
 return <ActionDialog title="Patient transfer" onClose={onClose}>
  <Form form={form} layout="vertical" className="pr-form" requiredMark={requiredMark} initialValues={{id:initialId,bed:initialBed}} onFinish={save}>
   <Row gutter={14}><Col xs={24} sm={12}><Form.Item name="id" label="Admitted Patient" rules={[{required:true,message:'Select a patient'}]}><Select showSearch optionFilterProp="label" placeholder="-- select patient --" options={active.map(patientOption)}/></Form.Item></Col>
    <Col xs={24} sm={12}><Form.Item name="bed" label="Move to Bed" rules={[{required:true,message:'Select a vacant bed'}]}><Select showSearch optionFilterProp="label" placeholder="-- select vacant bed --" options={beds}/></Form.Item></Col></Row>
   <DialogActions onCancel={onClose} confirmLabel="Transfer" loading={saving}/>
  </Form>
 </ActionDialog>
}

export function DischargeDialog({active,initialId,onClose,onDone}:{active:IpAdmissionRow[];initialId?:string;onClose:()=>void;onDone:(msg:string)=>void}){
 const {message}=App.useApp();const [form]=Form.useForm<{id:string;summary:string}>();const {saving,run}=useSave();const selectedId=Form.useWatch('id',form)??initialId;const accounts=useResource(()=>selectedId?ipApi.settlement(selectedId):Promise.resolve(null),[selectedId]);
 async function save(v:{id:string;summary:string}){const r=active.find(x=>x.id===v.id)!;if(await run(async()=>{await ipApi.discharge(v.id,v.summary.trim());return true},'The discharge could not be saved.'))onDone(`${r.patientName} discharged. Bed ${r.bedLabel} is now vacant.`)}
 async function intimate(){const id=form.getFieldValue('id');if(!id){form.validateFields(['id']);return}const r=active.find(x=>x.id===id)!;
  if(await run(async()=>{await ipApi.intimate(id);return true},'The intimation could not be recorded.'))message.success(`Discharge intimation recorded for ${r.patientName}.`)}
 return <ActionDialog width={600} title={<span className="ip-dialog-title">Discharge Patient <button type="button" className="ip-intimation" onClick={intimate}>Send Intimation</button></span>} onClose={onClose}>
  <Form form={form} layout="vertical" className="pr-form" requiredMark={requiredMark} initialValues={{id:initialId}} onFinish={save}>
   <Row gutter={14}><Col xs={24} sm={12}><Form.Item name="id" label="Admitted Patient" rules={[{required:true,message:'Select a patient'}]}><Select showSearch optionFilterProp="label" placeholder="-- select patient --" options={active.map(patientOption)}/></Form.Item></Col>
    <Col xs={24} sm={12}><Form.Item name="summary" label="Discharge summary" rules={[{required:true,whitespace:true,message:'Enter the discharge summary'}]}><Input placeholder="write here"/></Form.Item></Col></Row>
   {selectedId&&<Alert showIcon style={{marginBottom:16}} type={accounts.data?.settled?'success':'warning'} title={accounts.loading?'Checking accounts…':accounts.error?'Accounts check failed':accounts.data?.reason??'Accounts not checked'} description={accounts.data?`Bills: ${accounts.data.billCount} · Outstanding: ₹${accounts.data.outstanding.toFixed(2)} · Pending refunds: ${accounts.data.pendingRefunds}`:undefined} action={<Button onClick={accounts.reload}>Refresh clearance</Button>}/>}
   <DialogActions onCancel={onClose} confirmLabel="Discharge & vacate room" loading={saving} disabled={!accounts.data?.settled||accounts.loading||!!accounts.error}/>
  </Form>
 </ActionDialog>
}
