import type {ReactNode} from 'react';
import {ArrowRightOutlined,TeamOutlined,ClockCircleOutlined,MedicineBoxOutlined,CheckCircleOutlined,InboxOutlined,WalletOutlined,CalendarOutlined} from '@ant-design/icons';
import './metric-card.css';

export default function MetricCard({label,value,description,icon,onClick}:{label:string;value:ReactNode;description?:string;icon?:ReactNode;onClick?:()=>void}){
 const name=label.toLowerCase();
 const tone=/complet|paid|available|recorded|receipts/.test(name)?'green':/pending|waiting|due|review|outstanding/.test(name)?'amber':/progress|surg|medic|theatre/.test(name)?'blue':'purple';
 const badge=icon??(/patient|registration/.test(name)?<TeamOutlined/>:/pending|waiting|due|time/.test(name)?<ClockCircleOutlined/>:/stock|inventory|grn|item/.test(name)?<InboxOutlined/>:/bill|payment|collection|amount|refund/.test(name)?<WalletOutlined/>:/appointment|schedule/.test(name)?<CalendarOutlined/>:tone==='green'?<CheckCircleOutlined/>:<MedicineBoxOutlined/>);
 const body=<><span className="hms-metric-top"><span className="hms-metric-icon">{badge}</span>{onClick&&<ArrowRightOutlined className="hms-metric-arrow"/>}</span><strong className="hms-metric-value">{typeof value==='number'?String(value).padStart(2,'0'):value}</strong><span className="hms-metric-label">{label}</span><span className="hms-metric-description">{description??(/pending|waiting|due|review/.test(name)?'Ready for the next step':/complet|paid|recorded/.test(name)?'Recorded activity retained':'Current workspace overview')}</span></>;
 return onClick?<button type="button" className={'hms-metric hms-metric-'+tone} onClick={onClick}>{body}</button>:<article className={'hms-metric hms-metric-'+tone}>{body}</article>;
}
