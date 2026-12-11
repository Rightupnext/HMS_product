import React from 'react';
import {Button,Card,Descriptions,Space,Table} from 'antd';
import {fmtStamp,type Activity} from './purchaseData';
import {fmtDate,fmtTime} from '../storeData';

export function InfoPanel({title,rows}:{title:string;rows:[string,React.ReactNode][]}){
 return <Card className="cs-card cs-info-card cs-kv-card" title={title}><Descriptions column={1} colon={false} size="small" items={rows.map(([label,children])=>({key:label,label,children}))}/></Card>;
}
export function StatusChips<T extends string>({all,value,options,onChange}:{all:string;value:T|'All';options:readonly T[];onChange:(v:T|'All')=>void}){
 return <Space wrap className="cs-chip-row">{(['All',...options] as (T|'All')[]).map(s=><Button key={s} type={value===s?'primary':'default'} aria-pressed={value===s} onClick={()=>onChange(s)}>{s==='All'?all:s}</Button>)}</Space>;
}
export function ListFooter({count,label}:{count:number;label:string}){
 return <div className="cs-table-footer"><span>Showing {count} {label} · Page 1 of 1</span><Space><Button disabled>Previous</Button><Button disabled>Next</Button></Space></div>;
}
export function ActivityTable({title='Activity History',rows,staffTitle='Staff',detailTitle='Details',fullDate=false}:{title?:string;rows:Activity[];staffTitle?:string;detailTitle?:string;fullDate?:boolean}){
 return <Card className="cs-card" title={title}><Table className="cs-table" rowKey={a=>a.at+a.activity} dataSource={rows} pagination={false} scroll={{x:760}} columns={[{title:fullDate?'Date & Time':'Date / Time',render:(_:unknown,a:Activity)=>fullDate?`${fmtDate(a.at)} · ${fmtTime(a.at)}`:fmtStamp(a.at)},{title:'Activity',dataIndex:'activity'},{title:staffTitle,dataIndex:'staff'},{title:detailTitle,dataIndex:'details'}]}/></Card>;
}
export const linkBtn=(label:string,onClick:()=>void,danger=false)=><Button key={label} type="link" size="small" danger={danger} onClick={onClick}>{label}</Button>;
export const inRange=(date:string,range:[{format:(f:string)=>string},{format:(f:string)=>string}]|null)=>!range||(date>=range[0].format('YYYY-MM-DD')&&date<=range[1].format('YYYY-MM-DD'));
