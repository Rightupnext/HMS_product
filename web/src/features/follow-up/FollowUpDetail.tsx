import React,{useState} from 'react';
import {Button,Select,Spin} from 'antd';
import {FormSection,PageActions,useSave} from '../../shared/ui';
import {useResource} from '../../shared/hooks/useResource';
import {dash,dateDash,dateTimeDash,dateShort,slot} from '../../shared/lib/format';
import {toOptions} from '../reference/api';
import {followUpsApi} from './api';
import {FollowUpDialog,NoteForm,TaskForm,type FollowUpDialogKind} from './FollowUpDialogs';
import {StatusText} from './FollowUpLists';
import type {FollowUpDetail as Detail,OutreachStatus} from './types';

type Tab='overview'|'notes'|'outreach'|'tasks';
const tabs:[Tab,string][]=[['overview','Overview'],['notes','Follow-up Notes'],['outreach','Outreach & Communication'],['tasks','Tasks & Reminders']];
const outreachOptions:OutreachStatus[]=['Pending','Contacted','Not Reachable','Confirmed'];

/** Follow-up Details: overview with quick actions, notes, outreach log and task assignment. */
export default function FollowUpDetail({id,user,onBack}:{id:string;user:string;onBack:()=>void}){
 const res=useResource(()=>followUpsApi.get(id),[id]);
 const [fresh,setFresh]=useState<Detail>();const [tab,setTab]=useState<Tab>('overview');const [dialog,setDialog]=useState<FollowUpDialogKind|null>(null);
 const d=fresh?.id===id?fresh:res.data;
 if(res.error&&!d)return <div className="pm-empty"><h3>Follow-up not found</h3><p>Choose a follow-up from the follow-up lists.</p><Button className="pr-dark" onClick={onBack}>Back to follow-up list</Button></div>;
 if(!d)return <div className="pp-loading"><Spin/></div>;
 const saved=(x?:Detail)=>{setDialog(null);if(x)setFresh(x);else{setFresh(undefined);res.reload()}};
 return <div className="fu-detail">
  <PageActions><Button onClick={onBack}>Back to follow-up list</Button></PageActions>
  <nav className="fu-tabs" aria-label="Follow-up detail sections">{tabs.map(([k,label])=><Button key={k} className={k===tab?'active':''} aria-current={k===tab?'page':undefined} onClick={()=>setTab(k)}>{label}</Button>)}</nav>
  {tab==='overview'&&<FormSection title="Patient & Follow-up Information">
   <dl className="fu-info">
    {([['Patient ID',d.patientId],['Patient Name',d.patientName],['Mobile Number',dash(d.mobile)],['Previous Visit',d.fromVisit],
     ['Consulting Doctor',d.doctor],['Follow-up Due Date',dateDash(d.dueDate)],['Follow-up Advice',d.advice],['Priority',d.priority],
     ['Follow-up Status',<StatusText key="s" value={d.status}/>],['Outreach Status',d.outreachStatus],['Next Appointment',d.nextAppointment?`${slot(d.nextAppointment)} · ${d.appointmentId}`:'Not Scheduled']] as [string,React.ReactNode][])
     .map(([k,v])=><div key={k}><dt>{k}:</dt><dd>{v}</dd></div>)}
   </dl>
   <div className="fu-quick">
    <Button disabled={d.status==='Scheduled'} title={d.status==='Scheduled'?'An appointment is already booked':undefined} onClick={()=>setDialog('schedule')}>Schedule Follow-up</Button>
    <Button onClick={()=>setDialog('note')}>Add Follow-up Note</Button>
    <Button onClick={()=>setDialog('reminder')}>Appointment Reminder</Button>
    <Button className="pr-dark" onClick={()=>setDialog('task')}>Assign Follow-up Task</Button>
   </div>
  </FormSection>}
  {tab==='notes'&&<FormSection title="Follow-up Notes">
   <NoteForm row={d} user={user} onSaved={setFresh}/>
   {d.notes.length>0&&<ul className="fu-log">{d.notes.map(n=><li key={n.id}><p>{n.text}</p><span>{n.by} · {dateTimeDash(n.at)}</span></li>)}</ul>}
  </FormSection>}
  {tab==='outreach'&&<Outreach d={d} user={user} onSaved={setFresh} onPreview={()=>setDialog('reminder')}/>}
  {tab==='tasks'&&<FormSection title="Tasks & Reminders">
   <TaskForm key={d.task?.at??'new'} row={d} user={user} onSaved={setFresh}/>
   <p className="fu-meta">{d.task?`Last updated by ${d.task.by} · ${dateTimeDash(d.task.at)}`:'No task assigned yet.'} · Reminder: {d.reminderStatus}{d.reminders[0]?` (${d.reminders[0].channel})`:''}</p>
  </FormSection>}
  <FollowUpDialog kind={dialog} row={d} user={user} onClose={()=>setDialog(null)} onSaved={saved}/>
 </div>
}

function Outreach({d,user,onSaved,onPreview}:{d:Detail;user:string;onSaved:(d:Detail)=>void;onPreview:()=>void}){
 const {saving,run}=useSave();
 const latest=d.reminders[0];
 const setOutreach=async(s:OutreachStatus)=>{const x=await run(()=>followUpsApi.setOutreach(d.id,s),'The outreach status could not be updated.');if(x)onSaved(x)};
 const markSent=async()=>{if(!latest)return;const x=await run(()=>followUpsApi.saveReminder(d.id,{channel:latest.channel,message:latest.message,status:'Sent'},user),'The reminder could not be marked as sent.');if(x)onSaved(x)};
 return <FormSection title="Outreach & Communication">
  <div className="fu-outreach-bar">
   <label>Outreach Status<Select showSearch optionFilterProp="label" aria-label="Outreach status" value={d.outreachStatus} disabled={saving} onChange={setOutreach} options={toOptions(outreachOptions)}/></label>
   <Button onClick={onPreview}>Preview Reminder</Button>
   {latest?.status==='Draft Approved'&&<Button className="pr-dark" loading={saving} onClick={markSent}>Mark Reminder as Sent</Button>}
  </div>
  {d.reminders.length?<ul className="fu-log">{d.reminders.map(r=><li key={r.at}><p>{r.message}</p><span>{r.channel} · <StatusText value={r.status}/> · {r.by} · {dateTimeDash(r.at)}</span></li>)}</ul>
   :<p className="fu-meta">No reminder has been drafted for this follow-up. Due {dateShort(d.dueDate)}.</p>}
 </FormSection>
}
