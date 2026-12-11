import {useState} from 'react';
import {Button,Card,Input,Select,Space} from 'antd';
import {FileSearchOutlined,SearchOutlined} from '@ant-design/icons';
import {generatedStamp} from './reportData';

export const PAGE_SIZE=20;
// Filters, search and sort survive moving into a report detail and back.
const memory=new Map<string,unknown>();
export function useRemembered<T>(key:string,initial:T):[T,(v:T)=>void]{
 const [value,setValue]=useState<T>(()=>(memory.get(key) as T|undefined)??initial);
 return [value,v=>{memory.set(key,v);setValue(v)}];
}

export function ReportSummary({meta,filters,onOutput,busy=false}:{meta:string;filters:string;onOutput?:()=>void;busy?:boolean}){
 return <div className="cs-report-summary">
  <div><p className="cs-caption">{meta}</p><p className="cs-caption">Applied filters: {filters}</p></div>
  {onOutput&&<Button disabled={busy} icon={<FileSearchOutlined aria-hidden="true"/>} onClick={onOutput}>Report Output / Preview</Button>}
 </div>;
}
export function GenerateActions({onGenerate,onReset}:{onGenerate:()=>void;onReset:()=>void}){
 return <Space wrap className="cs-form-row"><Button type="primary" onClick={onGenerate}>Generate Report</Button><Button onClick={onReset}>Reset Filters</Button></Space>;
}
export function SearchSort({query,onQuery,sort,onSort,options}:{query:string;onQuery:(v:string)=>void;sort:string;onSort:(v:string)=>void;options:string[]}){
 return <div className="cs-filter-grid cs-form-grid-2 cs-no-top">
  <div className="cs-field"><label htmlFor="cs-rpt-search">Search results</label><Input id="cs-rpt-search" allowClear prefix={<SearchOutlined aria-hidden="true"/>} placeholder="Search within filtered records" value={query} onChange={e=>onQuery(e.target.value)}/></div>
  <div className="cs-field"><label htmlFor="cs-rpt-sort">Sort results</label><Select showSearch optionFilterProp="label" id="cs-rpt-sort" value={sort} onChange={onSort} options={options.map(value=>({value,label:value}))}/></div>
 </div>;
}
/** Draft and applied filters, generation time, search and sort for one report, remembered across detail views. */
export function useReportState<F>(key:string,defaults:F,sorts:string[]){
 const [draft,setDraft]=useRemembered<F>(key+'.draft',defaults);
 const [applied,setApplied]=useRemembered<F>(key+'.applied',defaults);
 const [stamp,setStamp]=useRemembered(key+'.stamp',generatedStamp());
 const [query,setQuery]=useRemembered(key+'.query','');
 const [sort,setSort]=useRemembered(key+'.sort',sorts[0]);
 const generate=(next:F)=>{setApplied(next);setStamp(generatedStamp())};
 const reset=()=>{setDraft(defaults);setQuery('');generate(defaults)};
 const set=(patch:Partial<F>)=>setDraft({...draft,...patch});
 const matches=(text:string)=>text.toLowerCase().includes(query.trim().toLowerCase());
 return {draft,set,applied,stamp,query,setQuery,sort,setSort,generate,reset,matches,sorts};
}
export function TabButtons<T extends string>({tabs,value,onChange}:{tabs:[T,string][];value:T;onChange:(t:T)=>void}){
 return <Space wrap>{tabs.map(([key,label])=><Button key={key} type={value===key?'primary':'default'} aria-pressed={value===key} onClick={()=>onChange(key)}>{label}</Button>)}</Space>;
}
/** Horizontal bars for one unit or currency; values are compared on a shared 0..max scale. */
export function BarChart({title,scaleLabel,bars}:{title:string;scaleLabel:string;bars:{label:string;value:number;text:string}[]}){
 const max=Math.max(0,...bars.map(b=>b.value));
 return <Card className="cs-card cs-info-card" title={title}>
  <p className="cs-caption">Scale: 0 to {scaleLabel||Math.round(max)} · selected filtered records only</p>
  <div className="cs-bars">{bars.map(b=><div key={b.label} className="cs-bar-row"><span>{b.label}</span><div className="cs-bar-track" role="img" aria-label={`${b.label}: ${b.text}`}><div className="cs-bar-fill" style={{width:max?`${b.value/max*100}%`:'0%'}}/></div><b>{b.text}</b></div>)}</div>
 </Card>;
}
export function usePage<T>(rows:T[]){
 const [page,setPage]=useState(1);
 const pages=Math.max(1,Math.ceil(rows.length/PAGE_SIZE)),current=Math.min(page,pages);
 return {rows:rows.slice((current-1)*PAGE_SIZE,current*PAGE_SIZE),pager:<div className="cs-table-footer"><span>Showing {rows.length} filtered records · Page {current} of {pages} · {PAGE_SIZE} rows per page</span><Space><Button disabled={current<=1} onClick={()=>setPage(current-1)}>Previous</Button><Button disabled={current>=pages} onClick={()=>setPage(current+1)}>Next</Button></Space></div>};
}
