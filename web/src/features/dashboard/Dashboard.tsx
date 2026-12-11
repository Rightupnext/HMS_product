import {Tag} from 'antd';
import {statusTone} from '../../shared/ui/statusTone';
import MetricCard from '../../shared/ui/MetricCard';
import React from 'react';
import {Dropdown} from 'antd';
import {Button} from '../../shared/ui/controls';
import {CalendarOutlined, CheckSquareOutlined, EllipsisOutlined, HomeOutlined, TeamOutlined, UnorderedListOutlined} from '@ant-design/icons';
import {ArrowRight} from '../../shared/ui/icons';
import './dashboard.css';

export type DashboardRow={patientId?:string;id:string;name:string;time:string;status:string;age?:number;sex?:string;complaint?:string;type?:string};
export type DashboardTarget='patients'|'op-registration'|'appointments'|'queue'|'inpatients'|'ip-admission'|'payments'|'followups'|'schedule-followup'|'tasks'|'book-appointment'|'clinical'|'investigations'|'assistant';
type Stat={value:number;label:string;target:DashboardTarget};

const pad=(n:number)=>n.toString().padStart(2,'0');

export default function Dashboard({currentPatientId,rows,department,doctor,stats,attention,ward,counselling,clinicalTasks,onPatientSection,onNavigate,onStart,onOpen}:{
 clinicalTasks:{kind:string;completed:boolean}[];onPatientSection:(id:string,section:'history'|'consultations'|'documents')=>void;currentPatientId?:string;rows:DashboardRow[];department:string;doctor:string;stats:Stat[];attention:Stat[];
 ward:{available:number;pending:number};counselling:{due:number;overdue:number};
 onNavigate:(target:DashboardTarget,status?:string)=>void;onStart:(id:string)=>void;onOpen:(id:string)=>void;
}){
 const current=rows.find(r=>(r.patientId??r.id)===currentPatientId)??rows.find(r=>r.status==='In progress');
 const quick:{label:string;target:DashboardTarget;icon:React.ReactNode}[]=[{label:'Patient records',target:'patients',icon:<TeamOutlined/>},{label:'OP Queue',target:'queue',icon:<UnorderedListOutlined/>},{label:'Clinical tasks',target:'tasks',icon:<CheckSquareOutlined/>},{label:'Assigned inpatients',target:'inpatients',icon:<HomeOutlined/>},{label:'Schedule follow-up',target:'schedule-followup',icon:<CalendarOutlined/>}];
 return <div className="fo-dashboard">
  <div className="fo-stats">{stats.filter(s=>s.target!=='op-registration'&&s.target!=='payments').map(s=><MetricCard key={s.label} value={s.value} label={s.label} description="Today’s workspace activity" onClick={()=>onNavigate(s.target,/waiting/i.test(s.label)?'Waiting':undefined)}/>)}</div>
  <section className="fo-panel fo-quick"><h2>Quick actions</h2><div className="fo-quick-grid">{quick.map(q=><Button key={q.label} className="fo-quick-button" onClick={()=>onNavigate(q.target)}>{q.icon}<span>{q.label}</span></Button>)}</div></section>

  <div className="fo-main">
   <section className="fo-panel fo-queue"><h2>Today’s appointments &amp; OP queue</h2><div className="fo-table-wrap"><table className="fo-table"><thead><tr><th>Time</th><th>Patient / UHID</th><th>Department</th><th>Doctor</th><th>Status</th><th className="fo-actions">Actions</th></tr></thead><tbody>{rows.length===0?<tr><td colSpan={6} className="fo-empty">No appointments today</td></tr>:rows.map(r=><tr key={r.id}><td>{r.time}</td><td><span className="fo-name">{r.name}</span><span className="fo-sub">{r.patientId??r.id}</span></td><td>{department}</td><td>{doctor}</td><td><Tag color={statusTone(r.status)}>{r.status}</Tag></td><td className="fo-actions">{(r.status==='Waiting'||r.status==='In progress')&&<Button className="fo-primary-action" onClick={()=>onStart(r.id)}>{r.status==='In progress'?'Resume':'Start'}</Button>}<Dropdown trigger={['click']} placement="bottomRight" menu={{items:[...(r.status==='Waiting'||r.status==='In progress'?[{key:'start',label:r.status==='In progress'?'Resume consultation':'Start consultation'}]:[]),{key:'open',label:'Open patient record'}],onClick:({key})=>key==='start'?onStart(r.id):onOpen(r.id)}}><Button className="fo-more" aria-label={`Actions for ${r.name}`}><EllipsisOutlined aria-hidden="true"/></Button></Dropdown></td></tr>)}</tbody></table></div></section>
   <section className="fo-panel fo-current-patient"><h2>Current patient</h2>{current?<><div className="fo-current-identity"><strong>{current.name}</strong><Tag color={statusTone(current.status)}>{current.status}</Tag></div><p>{current.patientId??current.id}{current.age!=null?' · '+current.age+' yrs':''}{current.sex?' · '+current.sex:''}</p><p>{current.type??'Visit'} · {current.time}</p><div className="fo-current-complaint"><span>Presenting complaint</span><p>{current.complaint?.trim()||'Not recorded'}</p></div><div className="fo-current-sections">{(['history','consultations','documents'] as const).map(section=><Button key={section} onClick={()=>onPatientSection(current.id,section)}>{section==='history'?'Medical history':section==='consultations'?'Consultations':'Documents'}</Button>)}</div><div className="fo-current-actions"><Button onClick={()=>onOpen(current.id)}>View patient</Button>{['Waiting','In progress'].includes(current.status)&&<Button onClick={()=>onStart(current.id)}>{current.status==='In progress'?'Resume consultation':'Start consultation'}</Button>}</div></>:<p>No current patient selected. Open a patient from the worklist.</p>}</section>
  </div>
  <div className="fo-workflows">{[
   {title:'Pending clinical tasks',items:[{label:'Consultations awaiting sign-off',value:clinicalTasks.filter(t=>!t.completed&&t.kind==='Consultation').length,target:'clinical'},{label:'Investigation results to review',value:clinicalTasks.filter(t=>!t.completed&&t.kind==='Investigation').length,target:'investigations'},{label:'Discharge summaries to approve',value:clinicalTasks.filter(t=>!t.completed&&t.kind==='Discharge summary').length,target:'inpatients'}]},
   {title:'Care follow-ups',items:[{label:'Follow-ups due today',value:counselling.due,target:'followups'},{label:'Assigned inpatients',value:stats.find(s=>s.target==='inpatients')?.value??0,target:'inpatients'},{label:'Treatment summaries to complete',value:clinicalTasks.filter(t=>!t.completed&&t.kind==='Treatment summary').length,target:'tasks'}]},
   {title:'AI documentation assistant',items:[{label:'Summary review tasks',value:clinicalTasks.filter(t=>!t.completed&&t.kind==='AI summary').length,target:'assistant'}]}
  ].map(group=><section className="fo-panel fo-workflow-card" key={group.title}><h2>{group.title}</h2><div className="fo-workflow-list">{group.items.map(item=><Button key={item.label} className="fo-workflow-action" onClick={()=>onNavigate(item.target as DashboardTarget)}><span>{item.label}</span><strong>{pad(item.value)}</strong><ArrowRight size={14}/></Button>)}</div></section>)}</div>
  <div className="fo-attention-row">   <section className="fo-panel fo-attention"><h2>Requires attention</h2><div className="fo-attention-list">{attention.filter(a=>!['patients','payments'].includes(a.target)).map(a=><Button key={a.label} className="fo-attention-item" onClick={()=>onNavigate(a.target)}><strong>{pad(a.value)}</strong><span>{a.label}</span></Button>)}</div></section></div>
  <div className="fo-bottom">
   <section className="fo-panel fo-summary"><h2>Ward &amp; bed availability</h2><p>{ward.available} beds available · {ward.pending} pending allocations</p><Button className="fo-link strong" onClick={()=>onNavigate('inpatients')}>View details <ArrowRight size={12}/></Button></section>
   <section className="fo-panel fo-summary"><h2>Counselling &amp; follow-up</h2><p>{counselling.due} due today · {counselling.overdue} overdue callbacks</p><Button className="fo-link strong" onClick={()=>onNavigate('followups')}>View details <ArrowRight size={12}/></Button></section>
  </div>
 </div>
}
