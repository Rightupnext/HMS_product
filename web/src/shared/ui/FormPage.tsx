import React,{useState} from 'react';
import {App,Form} from 'antd';
import type {FormInstance} from 'antd';
import {DownOutlined} from '@ant-design/icons';

export const requiredMark=(label:React.ReactNode,{required}:{required:boolean})=><>{label}{required&&<span className="pr-required">*</span>}</>;

/**
 * Standard front-office form: vertical layout, red asterisk after required labels,
 * a toast naming every invalid field, and header actions (Clear/Cancel + Save).
 */
export function FormPage<T>({form,initialValues,onFinish,actions,children,className}:{form:FormInstance<T>;initialValues?:Partial<T>;onFinish:(values:T)=>void|Promise<void>;actions:React.ReactNode;children:React.ReactNode;className?:string}){
 const {message}=App.useApp();
 return <Form form={form} layout="vertical" className={'pr-form '+(className??'')} requiredMark={requiredMark} initialValues={initialValues as never} onFinish={onFinish}
  onFinishFailed={({errorFields})=>{message.error(`Please check: ${errorFields.map(f=>f.errors[0]).join(', ')}.`);form.scrollToField(errorFields[0]?.name,{block:'center'})}}>
  <div className="pr-page-actions">{actions}</div>
  {children}
 </Form>
}

/** Collapsible section with the blue-grey header bar used across registration forms and profiles. */
export function FormSection({title,children}:{title:string;children:React.ReactNode}){
 const [open,setOpen]=useState(true);
 return <section className="pr-section"><button type="button" className="pr-section-head" aria-expanded={open} onClick={()=>setOpen(!open)}><span>{title}</span><DownOutlined aria-hidden="true" className={open?'':'collapsed'}/></button>{open?<div className="pr-section-body">{children}</div>:null}</section>
}

/** Run an async save, showing the error message (e.g. a server validation error) as a toast. */
export function useSave(){
 const {message}=App.useApp();const [saving,setSaving]=useState(false);
 return {saving,run:async<R,>(fn:()=>Promise<R>,fallbackError:string):Promise<R|undefined>=>{
  setSaving(true);
  try{return await fn()}catch(e){message.error((e as Error).message||fallbackError);return undefined}finally{setSaving(false)}
 }};
}
