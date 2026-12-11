import type { ReactNode } from 'react';
import { createContext, useContext } from 'react';
import { Empty, Table, type TableProps } from 'antd';
import dayjs from 'dayjs';
import type { RecordStatus } from './pricingData';

export function PricingStatus({status}:{status:RecordStatus}){
  return <span className={`pp-status pp-status-${status==='Active'?'active':status==='Inactive'?'inactive':'unspecified'}`}>{status}</span>;
}
export const dateLabel=(date:string)=>date&&dayjs(date).isValid()?dayjs(date).format('DD MMM YYYY'):'Not recorded';
export const validityLabel=(from:string,to:string)=>from?`${dateLabel(from)} – ${to?dateLabel(to):'No end date'}`:'Not recorded';
export function PricingSection({title,items,children,className=''}:{title:string;items?:[string,ReactNode][];children?:ReactNode;className?:string}){
  return <section className={`dc-detail-section pp-section ${className}`}><h2>{title}</h2>{items&&<dl className="pp-information">{items.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value||'Not recorded'}</dd></div>)}</dl>}{children}</section>;
}
export function PricingTable<T extends object>(props:TableProps<T>){
  return <div className="dc-table-wrap pp-table"><Table<T> pagination={{showTotal:(total:number,range:[number,number])=>`Showing ${range[0]}–${range[1]} of ${total} records`}} rowKey="id" locale={{emptyText:<Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No matching records. Try another search or filter."/>}} {...props}/></div>;
}
export function SampleNote({children}:{children?:ReactNode}){const {demo}=usePricingMode();return <p className="pp-note">{demo?(children||'Illustrative values · Not hospital pricing. Changes are saved in this browser.'):'Connected pricing catalog · Changes are saved to the hospital database.'}</p>;}
export const PricingModeContext=createContext({demo:true});
export const usePricingMode=()=>useContext(PricingModeContext);
