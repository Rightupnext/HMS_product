import {statusTone} from '../../shared/ui/statusTone';
import MetricCard from '../../shared/ui/MetricCard';
import React from 'react';
import {Button,Card,Empty,Tag} from 'antd';
export function Heading({title,description,actions}:{title:string;description?:string;actions?:React.ReactNode}){return <div className="ph-heading flex flex-wrap items-start justify-between gap-4"><div><h1>{title}</h1>{description&&<p>{description}</p>}</div><div className="flex flex-wrap gap-2">{actions}</div></div>}
export function Status({value}:{value:string}){return <Tag color={statusTone(value)}>{value}</Tag>}
export function Field({label,children}:{label:string;children:React.ReactNode}){return <label className="ph-field">{label}{children}</label>}
export function EmptyState({text,action,onClick}:{text:string;action?:string;onClick?:()=>void}){return <Empty description={text}>{action&&<Button onClick={onClick}>{action}</Button>}</Empty>}
export function Stats({items}:{items:[string,string|number][]}){return <div className="ph-stats grid grid-cols-2 xl:grid-cols-4 gap-4">{items.map(([label,value])=><MetricCard key={label} label={label} value={value}/>)}</div>}
export function Info({data}:{data:Record<string,any>}){return <dl className="ph-info grid grid-cols-1 md:grid-cols-2 gap-5">{Object.entries(data).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{typeof v==='boolean'?v?'Yes':'No':v===0?'0':v||'Not recorded'}</dd></div>)}</dl>}
