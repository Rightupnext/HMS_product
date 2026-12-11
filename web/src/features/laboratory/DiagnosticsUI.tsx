import MetricCard from '../../shared/ui/MetricCard';
import { type ReactNode } from 'react';
import { createContext,useContext } from 'react';
import { Empty } from 'antd';
import dayjs from 'dayjs';

export function StatusBadge({ status }: { status: string }) {
  const classes: Record<string,string> = { Requested:'pending', Collected:'collected', 'Result entered':'processing', Verified:'verified', Completed:'completed', Draft:'processing', 'Pending verification':'pending', 'Pending approval':'collected', Released:'completed', 'Correction required':'correction' };
  return <span className={`dc-status-${classes[status] ?? 'pending'}`}>{status}</span>;
}
export function Metrics({ items, six = false }: { items: { label:string;value:number;sub?:string }[]; six?:boolean }) {
  return <div className={six ? 'dc-stats' : 'dc-summary-row'} style={!six ? {gridTemplateColumns:`repeat(${items.length},minmax(0,1fr))`} : undefined}>{items.map(item => <MetricCard key={item.label} label={item.label} value={item.value} description={item.sub}/>)}</div>;
}
export function DetailsSection({ title, items, children, className = '' }: { title:string;items?:[string,ReactNode][];children?:ReactNode;className?:string }) {
  return <section className={`dc-detail-section ${className}`}><h2>{title}</h2>{items && <dl className="dc-detail-grid">{items.map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value || 'Not supplied'}</dd></div>)}</dl>}{children}</section>;
}
export const formatDate = (value?:string, time=false) => value && dayjs(value).isValid() ? dayjs(value).format(time ? 'DD MMM YYYY, HH:mm' : 'DD MMM YYYY') : 'Not recorded';
export const emptyTable = <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No matching records. Try another search or date."/>;
export const LaboratoryModeContext=createContext({demo:true,canVerify:true,canApprove:true});
export const useLaboratoryMode=()=>useContext(LaboratoryModeContext);
