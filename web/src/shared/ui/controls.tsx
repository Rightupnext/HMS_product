import React from 'react';
import {Button as AntButton,Input as AntInput,Select as AntSelect,Form as AntForm} from 'antd';
import {SearchOutlined,UserOutlined} from '@ant-design/icons';
export function Button({type,onClick,...props}:React.ButtonHTMLAttributes<HTMLButtonElement>){return <AntButton {...props as any} htmlType={type??'button'} onClick={onClick as any}/>}
export function Input(props:React.ComponentProps<typeof AntInput>){return <AntInput {...props} prefix={props.prefix??(String(props.placeholder??'').toLowerCase().includes('search')?<SearchOutlined/>:undefined)}/>}
export const TextArea=AntInput.TextArea;
export function Select({children,onChange,value,...props}:React.SelectHTMLAttributes<HTMLSelectElement>){const options=React.Children.toArray(children).filter(React.isValidElement).map((child:any)=>({value:child.props.value??child.props.children,label:child.props.children}));return <AntSelect {...props as any} value={value as string} onChange={v=>onChange?.({target:{value:v},currentTarget:{value:v}} as any)} options={options}/>}
export function Form({onSubmit,children,...props}:React.FormHTMLAttributes<HTMLFormElement>){return <AntForm {...props as any} layout="vertical" onSubmitCapture={onSubmit as any}>{children}</AntForm>}
