import React from 'react';
import {App,Button,DatePicker,Form,Input,Modal,Select} from 'antd';
import dayjs from 'dayjs';
import {requiredMark,useSave} from '../../shared/ui';
import {toOptions,useReference} from '../reference/api';
import {appointmentsApi} from '../appointments/api';
import {followUpsApi} from './api';
import {followUpStaff} from './local';
import type {FollowUpDetail,FollowUpRow,FollowUpTaskInput,ReminderChannel} from './types';

export type FollowUpDialogKind='schedule'|'note'|'reminder'|'task';
type DialogProps={row:FollowUpRow;user:string;onClose:()=>void;onSaved:(d?:FollowUpDetail)=>void};

const appointmentTypes=['Follow-up Consultation','Lab Result Review','Medication Review','Procedure Review'];
const channels:ReminderChannel[]=['SMS','WhatsApp','Voice Call','Email'];
/** Half-hourly outpatient slots, 09:00 AM – 05:00 PM. */
const timeOptions=Array.from({length:17},(_,i)=>dayjs('2000-01-01T09:00').add(i*30,'minute')).map(t=>({value:t.format('HH:mm'),label:t.format('hh:mm A')}));

/** Modal shell for the follow-up dialogs: title, vertical form, Cancel + dark confirm button on the left. */
function FuDialog<T>({title,width=760,form,initialValues,onFinish,onClose,confirmLabel,saving,children}:{title:string;width?:number;form:ReturnType<typeof Form.useForm<T>>[0];initialValues?:Partial<T>;onFinish:(v:T)=>void;onClose:()=>void;confirmLabel:string;saving:boolean;children:React.ReactNode}){
 const {message}=App.useApp();
 return <Modal className="fu-dialog" open title={title} onCancel={onClose} footer={null} width={width} centered destroyOnHidden styles={{mask:{background:'rgba(55,60,68,.55)'}}}>
  <Form form={form} layout="vertical" className="pr-form" requiredMark={requiredMark} initialValues={initialValues as never} onFinish={onFinish}
   onFinishFailed={({errorFields})=>message.error(`Please check: ${errorFields.map(f=>f.errors[0]).join(', ')}.`)}>
   {children}
   <div className="fu-dialog-actions"><Button onClick={onClose}>Cancel</Button><Button className="pr-dark" htmlType="submit" loading={saving}>{confirmLabel}</Button></div>
  </Form>
 </Modal>
}

type ScheduleValues={doctor:string;type:string;date:dayjs.Dayjs;time:string};
export function ScheduleFollowUpDialog({row,onClose,onSaved}:DialogProps){
 const {doctors}=useReference();const {saving,run}=useSave();const {message}=App.useApp();const [form]=Form.useForm<ScheduleValues>();
 const due=dayjs(row.dueDate);const first=due.isAfter(dayjs(),'day')?due:dayjs().add(1,'day');
 async function save(v:ScheduleValues){
  const slot=`${v.date.format('YYYY-MM-DD')}T${v.time}`;
  if(!dayjs(slot).isAfter(dayjs()))return void message.error('Choose a future date and time.');
  const appt=await run(()=>appointmentsApi.book({patientId:row.patientId,doctor:v.doctor,slot,reason:row.advice!=='—'?`${v.type}: ${row.advice}`:v.type,followUpId:row.id}),'The follow-up appointment could not be booked. Please retry.');
  if(appt){message.success(`Follow-up appointment ${appt.id} booked for ${row.patientName}.`);onSaved()}
 }
 return <FuDialog title="Schedule Follow-up Appointment" form={form} initialValues={{doctor:row.doctor,type:appointmentTypes[0],date:first,time:'10:30'}} onFinish={save} onClose={onClose} confirmLabel="Confirm Follow-up Appointment" saving={saving}>
  <div className="fu-grid">
   <div><Form.Item label="Patient" required><Select showSearch optionFilterProp="label" disabled value={row.patientId} options={[{value:row.patientId,label:`${row.patientName} · ${row.patientId}`}]}/></Form.Item></div>
   <div><Form.Item name="doctor" label="Doctor" rules={[{required:true,message:'Select a doctor'}]}><Select showSearch optionFilterProp="label" placeholder="-- select doctor --" options={toOptions(doctors)}/></Form.Item></div>
   <div><Form.Item name="type" label="Appointment Type" rules={[{required:true,message:'Select the appointment type'}]}><Select showSearch optionFilterProp="label" options={toOptions(appointmentTypes)}/></Form.Item></div>
   <div><Form.Item name="date" label="Appointment Date" rules={[{required:true,message:'Select the appointment date'}]}><DatePicker inputReadOnly placement="bottomLeft" format="DD MMM YYYY" disabledDate={d=>d.isBefore(dayjs(),'day')}/></Form.Item></div>
   <div><Form.Item name="time" label="Time" rules={[{required:true,message:'Select the appointment time'}]}><Select showSearch optionFilterProp="label" options={timeOptions}/></Form.Item></div>
  </div>
 </FuDialog>
}

const noteRules=[{required:true,whitespace:true,message:'Enter the follow-up note'},{max:2000,message:'Keep the note under 2000 characters'}];
export function AddNoteDialog({row,user,onClose,onSaved}:DialogProps){
 const {saving,run}=useSave();const {message}=App.useApp();const [form]=Form.useForm<{text:string}>();
 async function save(v:{text:string}){const d=await run(()=>followUpsApi.addNote(row.id,v.text.trim(),user),'The note could not be saved. Please retry.');if(d){message.success('Follow-up note saved.');onSaved(d)}}
 return <FuDialog title="Add Follow-up Note" form={form} onFinish={save} onClose={onClose} confirmLabel="Save Note" saving={saving}>
  <div className="fu-grid"><div className="fu-wide"><Form.Item name="text" label="Follow-up Note" rules={noteRules}><Input.TextArea rows={3} placeholder="Enter patient response, follow-up details and next action..."/></Form.Item></div></div>
 </FuDialog>
}

/** Inline note editor for the Follow-up Notes tab. */
export function NoteForm({row,user,onSaved}:{row:FollowUpRow;user:string;onSaved:(d:FollowUpDetail)=>void}){
 const {saving,run}=useSave();const {message}=App.useApp();const [form]=Form.useForm<{text:string}>();
 async function save(v:{text:string}){const d=await run(()=>followUpsApi.addNote(row.id,v.text.trim(),user),'The note could not be saved. Please retry.');if(d){message.success('Follow-up note saved.');form.resetFields();onSaved(d)}}
 return <Form form={form} layout="vertical" className="pr-form fu-inline-form" onFinish={save}>
  <Form.Item name="text" label="Follow-up Note" rules={noteRules}><Input.TextArea rows={3} placeholder="Enter follow-up note, patient response or next action..."/></Form.Item>
  <Button className="pr-dark" htmlType="submit" loading={saving}>Save Note</Button>
 </Form>
}

export const reminderMessage=(row:FollowUpRow)=>`Dear ${row.patientName}, please confirm your follow-up appointment with ${row.doctor}. Contact the front office for assistance.`;
export function ReminderDialog({row,user,onClose,onSaved}:DialogProps){
 const {saving,run}=useSave();const {message}=App.useApp();const [form]=Form.useForm<{channel:ReminderChannel;message:string}>();
 async function save(v:{channel:ReminderChannel;message:string}){
  const d=await run(()=>followUpsApi.saveReminder(row.id,{channel:v.channel,message:v.message.trim(),status:'Draft Approved'},user),'The reminder draft could not be saved. Please retry.');
  if(d){message.success('Reminder draft approved.');onSaved(d)}
 }
 return <FuDialog title="Appointment Reminder Preview" width={900} form={form} initialValues={{channel:'SMS',message:reminderMessage(row)}} onFinish={save} onClose={onClose} confirmLabel="Approve Reminder Draft" saving={saving}>
  <div className="fu-grid fu-grid-reminder">
   <div><Form.Item name="channel" label="Communication Channel" rules={[{required:true,message:'Select a communication channel'}]}><Select showSearch optionFilterProp="label" options={toOptions(channels)}/></Form.Item></div>
   <div className="fu-wide"><Form.Item name="message" label="Reminder Message" rules={[{required:true,whitespace:true,message:'Enter the reminder message'},{max:480,message:'Keep the message under 480 characters'}]}><Input.TextArea rows={3}/></Form.Item></div>
  </div>
 </FuDialog>
}

type TaskValues=Omit<FollowUpTaskInput,'dueDate'>&{dueDate:dayjs.Dayjs};
const taskInitial=(row:FollowUpDetail|FollowUpRow,user:string):Partial<TaskValues>=>{const t='task' in row?row.task:undefined;
 return t?{...t,dueDate:dayjs(t.dueDate)}:{assignedTo:followUpStaff.includes(user)?user:followUpStaff[0],dueDate:dayjs().add(1,'day'),priority:row.priority,status:'Open',description:'Call patient, confirm follow-up and record outcome.'}};
function TaskFields({descriptionLabel='Description'}:{descriptionLabel?:string}){
 return <div className="fu-grid">
  <div><Form.Item name="assignedTo" label="Assigned Staff" rules={[{required:true,message:'Select the assigned staff'}]}><Select showSearch optionFilterProp="label" options={toOptions(followUpStaff)}/></Form.Item></div>
  <div><Form.Item name="dueDate" label="Due Date" rules={[{required:true,message:'Select the task due date'}]}><DatePicker inputReadOnly placement="bottomLeft" format="DD MMM YYYY"/></Form.Item></div>
  <div><Form.Item name="priority" label="Priority" rules={[{required:true,message:'Select the priority'}]}><Select showSearch optionFilterProp="label" options={toOptions(['High','Medium','Low'])}/></Form.Item></div>
  <div><Form.Item name="status" label="Task Status" rules={[{required:true,message:'Select the task status'}]}><Select showSearch optionFilterProp="label" options={toOptions(['Open','In Progress','Completed'])}/></Form.Item></div>
  <div className="fu-wide"><Form.Item name="description" label={descriptionLabel} rules={[{max:1000,message:'Keep the description under 1000 characters'}]}><Input.TextArea rows={3}/></Form.Item></div>
 </div>
}
const toTask=(v:TaskValues):FollowUpTaskInput=>({...v,dueDate:v.dueDate.format('YYYY-MM-DD'),description:(v.description??'').trim()});

export function TaskDialog({row,user,onClose,onSaved}:DialogProps){
 const {saving,run}=useSave();const {message}=App.useApp();const [form]=Form.useForm<TaskValues>();
 async function save(v:TaskValues){const d=await run(()=>followUpsApi.saveTask(row.id,toTask(v),user),'The task could not be saved. Please retry.');if(d){message.success(`Follow-up task assigned to ${v.assignedTo}.`);onSaved(d)}}
 return <FuDialog title="Follow-up Task Assignment" width={900} form={form} initialValues={taskInitial(row,user)} onFinish={save} onClose={onClose} confirmLabel="Save Task Assignment" saving={saving}><TaskFields/></FuDialog>
}

/** Inline task editor for the Tasks & Reminders tab. */
export function TaskForm({row,user,onSaved}:{row:FollowUpDetail;user:string;onSaved:(d:FollowUpDetail)=>void}){
 const {saving,run}=useSave();const {message}=App.useApp();const [form]=Form.useForm<TaskValues>();
 async function save(v:TaskValues){const d=await run(()=>followUpsApi.saveTask(row.id,toTask(v),user),'The task could not be saved. Please retry.');if(d){message.success('Follow-up task saved.');onSaved(d)}}
 return <Form form={form} layout="vertical" className="pr-form fu-inline-form" requiredMark={requiredMark} initialValues={taskInitial(row,user) as never} onFinish={save}>
  <TaskFields descriptionLabel="Task Description"/>
  <Button className="pr-dark" htmlType="submit" loading={saving}>Save Task</Button>
 </Form>
}

/** Renders whichever follow-up dialog is open. */
export function FollowUpDialog({kind,...p}:DialogProps&{kind:FollowUpDialogKind|null}){
 if(kind==='schedule')return <ScheduleFollowUpDialog {...p}/>;
 if(kind==='note')return <AddNoteDialog {...p}/>;
 if(kind==='reminder')return <ReminderDialog {...p}/>;
 if(kind==='task')return <TaskDialog {...p}/>;
 return null;
}
