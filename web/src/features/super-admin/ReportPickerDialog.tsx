import {useState} from 'react';
import {Button,Input,Modal,Empty} from 'antd';
import {ArrowRightOutlined,AppstoreOutlined,FileTextOutlined,CheckOutlined} from '@ant-design/icons';
import {reportCategories,reportsInCategory,reportCategory} from './reportsCatalog';
export type ReportPickerState={mode:'category'|'report';category:string};
export default function ReportPickerDialog({state,selectedReport,onCategory,onReport,onClose}:{state:ReportPickerState;selectedReport?:string;onCategory:(category:string)=>void;onReport:(id:string)=>void;onClose:()=>void}){
 const [search,setSearch]=useState('');
 const categories=['All categories',...reportCategories].filter(c=>c.toLowerCase().includes(search.trim().toLowerCase()));
 const reports=reportsInCategory(state.category).filter(r=>`${r.title} ${reportCategory(r.title)}`.toLowerCase().includes(search.trim().toLowerCase()));
 return <Modal open title={state.mode==='category'?'Select report category':`Select report · ${state.category}`} width={state.mode==='report'&&state.category==='All categories'?760:520} onCancel={onClose} footer={<Button onClick={onClose}>Cancel</Button>} className="rp-picker-dialog"><p className="rp-picker-help">{state.mode==='category'?'Choose a category, then select a report.':'Choose the report to open. No source data is changed.'}</p><Input.Search autoFocus allowClear aria-label={state.mode==='category'?'Search report categories':'Search available reports'} placeholder={state.mode==='category'?'Search categories':'Search reports'} value={search} onChange={e=>setSearch(e.target.value)}/><div className={'rp-picker-list'+(state.mode==='report'&&state.category==='All categories'?' rp-picker-all':'')}>
 {state.mode==='category'?categories.map(c=><button type="button" key={c} onClick={()=>onCategory(c)}><AppstoreOutlined/><span>{c}</span><small>{reportsInCategory(c).length} reports</small><ArrowRightOutlined/></button>):reports.map(r=><button type="button" key={r.key} aria-current={selectedReport===r.key?'true':undefined} onClick={()=>onReport(r.key)}><FileTextOutlined/><span>{r.title}</span>{selectedReport===r.key?<CheckOutlined/>:<ArrowRightOutlined/>}</button>)}
 {!(state.mode==='category'?categories.length:reports.length)&&<Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No matching options"/>}
 </div></Modal>;
}
