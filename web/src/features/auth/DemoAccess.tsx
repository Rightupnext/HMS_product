import React from 'react';
import {Alert,Button,Card,Form,Input} from 'antd';
import {ArrowRightOutlined,LockOutlined,UserOutlined} from '@ant-design/icons';
import type {WorkspaceUser} from './WorkspaceLogin';
import './demo-access.css';
export const demoWorkspaces:{role:WorkspaceUser['role'];name:string;description:string}[]=[
 {role:'management',name:'Management',description:'Hospital overview and operational reports'},
 {role:'doctor',name:'Doctor',description:'Consultations and clinical records'},
 {role:'front-office',name:'Front office',description:'Registration, appointments and admissions'},
 {role:'nurse',name:'Nurse',description:'Assessments, medication and handover'},
 {role:'pharmacy',name:'Pharmacy',description:'Medicines, purchase and dispensing'},
 {role:'laboratory',name:'Laboratory',description:'Investigation requests and results'},
 {role:'ot',name:'Operation theatre',description:'Bookings, surgery and recovery'},
 {role:'central-store',name:'Central store',description:'Procurement and stock transactions'},
 {role:'billing',name:'Billing',description:'Bills, collections and refunds'},
 {role:'pricing',name:'Pricing',description:'Service prices and packages'},
 {role:'super-admin',name:'Super Admin',description:'Users, permissions and configuration'}
];
export function DemoEntry({onSuccess}:{onSuccess:()=>void}){
 const [error,setError]=React.useState('');
 return <main className="hms-demo-entry"><Card className="hms-demo-login"><span className="hms-brand" aria-label="HMS"><span className="hms-brand-mark">+</span><span className="hms-brand-text">HMS<small>Hospital Management</small></span></span><h1>HMS demo login</h1><p>Sign in to choose a workspace.</p>{error&&<Alert type="error" showIcon title={error}/>}<Form layout="vertical" requiredMark={false} onFinish={(v:{username:string;password:string})=>{if(v.username.trim()==='democdfc'&&v.password==='cdfc'){setError('');onSuccess()}else setError('Incorrect username or password.')}}><Form.Item name="username" label="Username" rules={[{required:true,message:'Enter your username.'}]}><Input autoComplete="username" prefix={<UserOutlined/>} placeholder="Enter username"/></Form.Item><Form.Item name="password" label="Password" rules={[{required:true,message:'Enter your password.'}]}><Input.Password autoComplete="current-password" prefix={<LockOutlined/>} placeholder="Enter password"/></Form.Item><Button type="primary" htmlType="submit" block>Sign in <ArrowRightOutlined/></Button></Form></Card></main>
}
export function DemoWorkspacePicker({onChoose,onSignOut}:{onChoose:(role:WorkspaceUser['role'])=>void;onSignOut:()=>void}){
 return <main className="hms-demo-picker"><header><span className="hms-brand" aria-label="HMS"><span className="hms-brand-mark">+</span><span className="hms-brand-text">HMS<small>Hospital Management</small></span></span><Button onClick={onSignOut}>Sign out</Button></header><h1>Choose a workspace</h1><p>Select a user role to open its workspace.</p><div className="hms-demo-workspace-grid">{demoWorkspaces.map(w=><Button className="hms-demo-workspace" key={w.role} onClick={()=>onChoose(w.role)}><span><strong>{w.name}</strong><small>{w.description}</small></span><ArrowRightOutlined aria-hidden="true"/></Button>)}</div></main>
}
