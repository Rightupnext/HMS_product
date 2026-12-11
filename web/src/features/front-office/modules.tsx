import React from 'react';
import {Button} from 'antd';
import {Activity,CalendarDays,ClipboardList,Clock3,HeartPulse,MessageSquareText,Plus,Users} from '../../shared/ui/icons';
import {FrontOfficePage} from '../../shared/ui';
import OpRegistrationList from '../op-registration/OpRegistrationList';
import OpRegistrationForm from '../op-registration/OpRegistrationForm';
import QueueManagement from '../queue/QueueManagement';
import IpAdmissionList from '../ip-registration/IpAdmissionList';
import IpAdmissionForm from '../ip-registration/IpAdmissionForm';
import AppointmentList from '../appointments/AppointmentList';
import AppointmentForm from '../appointments/AppointmentForm';
import WardOverview from '../ward/WardOverview';
import CounsellingRecords from '../counselling/CounsellingRecords';
import CounsellingForm from '../counselling/CounsellingForm';
import FollowUpLists,{followUpTabs,type FollowUpView} from '../follow-up/FollowUpLists';
import FollowUpDetail from '../follow-up/FollowUpDetail';
import type {AppointmentPrefill} from '../appointments/types';

export type FoModuleKey='opreg'|'queue'|'ipreg'|'appointments'|'ward'|'counselling'|'followup';
export type FoNav={module:FoModuleKey;route:string;id?:string;prefill?:AppointmentPrefill;serial:number};
export type FoTarget=Omit<FoNav,'serial'>;
export type FoContext={go:(t:FoTarget)=>void;openPatient:(id:string,target:'profile'|'visits')=>void;currentUser:string;queueVersion:unknown};

type Route={title:string;subtitle:string;crumb?:string;menu?:string;tab?:string;render:(nav:FoNav,ctx:FoContext)=>React.ReactNode};
type FoModule={key:FoModuleKey;label:string;crumb:string;crumbTarget?:FoTarget;icon:React.ComponentType<{size?:number}>;defaultRoute:string;routes:Record<string,Route>};

const sub='Front Office operational workspace';

/** Every front-office module: menu entries, routes, titles, breadcrumbs, sub-tabs and screens. */
export const foModules:FoModule[]=[
 {key:'opreg',label:'OP Registration',crumb:'OP Registration',icon:ClipboardList,defaultRoute:'list',routes:{
  list:{title:'OP Registration List',subtitle:'Track OP visits, tokens and consultation status',menu:'OP Registration List',tab:'OP Registration List',render:(_,c)=><OpRegistrationList onNew={()=>c.go({module:'opreg',route:'new'})} onPatient={c.openPatient}/>},
  new:{title:'New OP Registration',subtitle:`New OP Registration · ${sub}`,crumb:'New Registration',menu:'New OP Registration',tab:'New OP Registration',render:(_,c)=><OpRegistrationForm onList={()=>c.go({module:'opreg',route:'list'})} onPatient={c.openPatient}/>},
 }},
 {key:'queue',label:'Queue Management',crumb:'OP Registration',crumbTarget:{module:'opreg',route:'list'},icon:Users,defaultRoute:'board',routes:{
  board:{title:'Token & Queue Management',subtitle:`OP Registration · ${sub}`,menu:'Queue Management',tab:'Token & Queue',render:(_,c)=><QueueManagement queueVersion={c.queueVersion}/>},
 }},
 {key:'ipreg',label:'IP Registration',crumb:'IP Registration',icon:HeartPulse,defaultRoute:'list',routes:{
  list:{title:'IP Admission List',subtitle:'Manage inpatient admissions, assigned beds and discharge status',menu:'IP Admission List',tab:'IP Admission List',render:(_,c)=><IpAdmissionList onNew={()=>c.go({module:'ipreg',route:'new'})} onPatient={id=>c.openPatient(id,'profile')}/>},
  new:{title:'New IP Admission',subtitle:'Manage inpatient admissions, assigned beds and discharge status',menu:'New IP Admission',tab:'New IP Admission',render:(_,c)=><IpAdmissionForm onList={()=>c.go({module:'ipreg',route:'list'})} onPatient={id=>c.openPatient(id,'profile')}/>},
 }},
 {key:'appointments',label:'Appointment Booking',crumb:'Appointment Booking',icon:CalendarDays,defaultRoute:'list',routes:{
  list:{title:'Appointment List',subtitle:`Appointment Booking · ${sub}`,menu:'Appointment List',tab:'Appointment List',render:(_,c)=><AppointmentList onBook={()=>c.go({module:'appointments',route:'new'})} onReschedule={id=>c.go({module:'appointments',route:'reschedule',id})} onPatient={id=>c.openPatient(id,'profile')}/>},
  new:{title:'Book Appointment',subtitle:`Appointment Booking · ${sub}`,menu:'Book Appointment',tab:'Book Appointment',render:(n,c)=><AppointmentForm prefill={n.prefill} onList={()=>c.go({module:'appointments',route:'list'})} onPatient={id=>c.openPatient(id,'profile')}/>},
  reschedule:{title:'Reschedule Appointment',subtitle:`Appointment Booking · ${sub}`,render:(n,c)=><AppointmentForm appointmentId={n.id} onList={()=>c.go({module:'appointments',route:'list'})} onPatient={id=>c.openPatient(id,'profile')}/>},
 }},
 {key:'ward',label:'Ward Management',crumb:'Ward Management',icon:Activity,defaultRoute:'overview',routes:{
  overview:{title:'Ward Management',subtitle:`Ward Management · ${sub}`,crumb:'Ward & Bed Overview',menu:'Ward Management',tab:'Ward & Bed Overview',render:(_,c)=><WardOverview onPatient={id=>c.openPatient(id,'profile')}/>},
 }},
 {key:'counselling',label:'Counselling',crumb:'Counselling & Follow-up',icon:MessageSquareText,defaultRoute:'records',routes:{
  records:{title:'Counselling Records',subtitle:`Counselling & Follow-up · ${sub}`,menu:'Counselling Records',tab:'Counselling Records',render:(_,c)=><CounsellingRecords onAdd={()=>c.go({module:'counselling',route:'new'})} onPatient={id=>c.openPatient(id,'profile')}/>},
  new:{title:'Add Counselling Session',subtitle:`Counselling & Follow-up · ${sub}`,menu:'Add Counselling Session',tab:'Add Counselling Session',render:(_,c)=><CounsellingForm counsellor={c.currentUser} onList={()=>c.go({module:'counselling',route:'records'})} onPatient={id=>c.openPatient(id,'profile')}/>},
 }},
 {key:'followup',label:'Follow-up',crumb:'Counselling & Follow-up',crumbTarget:{module:'counselling',route:'records'},icon:Clock3,defaultRoute:'due',routes:{
  ...Object.fromEntries(followUpTabs.map(([view,title]):[string,Route]=>[view,{title,subtitle:`Counselling & Follow-up · ${sub}`,menu:title,tab:title,
   render:(_,c)=><FollowUpLists view={view} user={c.currentUser} onView={(v:FollowUpView)=>c.go({module:'followup',route:v})} onDetail={id=>c.go({module:'followup',route:'detail',id})} onPatient={id=>c.openPatient(id,'profile')}/>}])),
  detail:{title:'Details',subtitle:`Counselling & Follow-up · ${sub}`,crumb:'Follow-up Details',render:(n,c)=><FollowUpDetail id={n.id??''} user={c.currentUser} onBack={()=>c.go({module:'followup',route:'due'})}/>},
 }},
];

const byKey=(k:FoModuleKey)=>foModules.find(m=>m.key===k)!;
const routeOf=(n:FoTarget)=>byKey(n.module).routes[n.route]??byKey(n.module).routes[byKey(n.module).defaultRoute];

// ---- Sidebar menu -------------------------------------------------------------
export const foMenuKey=(m:FoModuleKey,r:string)=>`fo:${m}:${r}`;
export function parseFoMenuKey(key:string):FoTarget|null{const [p,m,r]=key.split(':');return p==='fo'&&m&&r?{module:m as FoModuleKey,route:r}:null}
export function foMenuItems(){
 return foModules.map(m=>{
  const entries=Object.entries(m.routes).filter(([,r])=>r.menu);const Icon=m.icon;
  if(entries.length===1)return {key:foMenuKey(m.key,entries[0][0]),label:entries[0][1].menu!,className:'menu-top-item',icon:<Icon size={18}/>};
  return {key:`fo-group:${m.key}`,label:<span className="long-menu-label">{m.label}</span>,icon:<Icon size={18}/>,children:entries.map(([id,r])=>({key:foMenuKey(m.key,id),label:r.menu!,icon:id==='new'?<Plus size={15}/>:<ClipboardList size={15}/>}))};
 });
}
export function foSelectedKey(n:FoNav){const m=byKey(n.module);return foMenuKey(n.module,m.routes[n.route]?.menu?n.route:m.defaultRoute)}
export function foOpenGroup(n:FoNav){return Object.values(byKey(n.module).routes).filter(r=>r.menu).length>1?`fo-group:${n.module}`:null}

// ---- Page chrome ----------------------------------------------------------------
export const foTitle=(n:FoNav):[string,string]=>{const r=routeOf(n);return [r.title,r.subtitle]};

export function FoBreadcrumb({nav,go}:{nav:FoNav;go:(t:FoTarget)=>void}){
 const m=byKey(nav.module);const r=routeOf(nav);
 const parent:FoTarget=m.crumbTarget??{module:m.key,route:m.defaultRoute};
 const onParent=parent.module===nav.module&&parent.route===nav.route;
 return <nav className="page-breadcrumb" aria-label="Breadcrumb"><ol><li>Front Office</li><li>{onParent?m.crumb:<Button className="text-link" onClick={()=>go(parent)}>{m.crumb}</Button>}</li><li aria-current="page">{r.crumb??r.title}</li></ol></nav>
}

export function FoTabs({nav,go}:{nav:FoNav;go:(t:FoTarget)=>void}){
 const m=byKey(nav.module);
 return <nav aria-label={`${m.label} views`}>{Object.entries(m.routes).filter(([,r])=>r.tab).map(([id,r])=><Button key={id} className={nav.route===id?'active':''} onClick={()=>go({module:m.key,route:id})}>{r.tab}</Button>)}</nav>
}

export function FoBody({nav,ctx}:{nav:FoNav;ctx:FoContext}){
 return <FrontOfficePage className={`fo-${nav.module}`} key={`${nav.module}-${nav.serial}`}>{routeOf(nav).render(nav,ctx)}</FrontOfficePage>
}
