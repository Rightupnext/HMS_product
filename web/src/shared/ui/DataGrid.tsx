import React,{useEffect,useState} from 'react';
import {Empty,Spin} from 'antd';
import {LeftOutlined,RightOutlined,SearchOutlined} from '@ant-design/icons';

export type Column<T>={key:string;title:React.ReactNode;render?:(row:T)=>React.ReactNode;className?:string;srOnlyTitle?:boolean};
type Props<T>={
 columns:Column<T>[];rows:T[];rowKey:(row:T)=>string;rowClassName?:(row:T)=>string|undefined;
 pageSize?:number;resetPageOn?:unknown;loading?:boolean;tableClassName?:string;
 empty:{title:string;description:string;actions?:React.ReactNode};
};

/** The front-office data table: grey panel, banded rows, numbered pagination and an empty state. */
export function DataGrid<T>({columns,rows,rowKey,rowClassName,pageSize=12,resetPageOn,loading,tableClassName,empty}:Props<T>){
 const [page,setPage]=useState(1);
 useEffect(()=>setPage(1),[resetPageOn]);
 const pageCount=Math.max(1,Math.ceil(rows.length/pageSize));const current=Math.min(page,pageCount);
 const pageRows=rows.slice((current-1)*pageSize,current*pageSize);
 return <div className="pl-table-card"><Spin spinning={!!loading} delay={150}>{rows.length||loading?<>
  <div className="pl-table-wrap"><table className={'pl-table '+(tableClassName??'')}><thead><tr>{columns.map(c=><th key={c.key} className={c.className}>{c.srOnlyTitle?<span className="sr-only">{c.title}</span>:c.title}</th>)}</tr></thead>
   <tbody>{pageRows.map(r=><tr key={rowKey(r)} className={rowClassName?.(r)}>{columns.map(c=><td key={c.key} className={c.className}>{c.render?c.render(r):String((r as Record<string,unknown>)[c.key]??'—')}</td>)}</tr>)}</tbody></table></div>
  {rows.length>0&&<div className="pl-footer"><span>Showing {(current-1)*pageSize+1}–{Math.min(current*pageSize,rows.length)} of {rows.length} results · {pageSize} per page</span><Pagination current={current} pageCount={pageCount} onChange={setPage}/></div>}
 </>:<div className="pm-empty"><Empty image={<span><SearchOutlined aria-hidden="true"/></span>} description={<><h3>{empty.title}</h3><p>{empty.description}</p></>}/>{empty.actions}</div>}</Spin></div>
}

export function Pagination({current,pageCount,onChange}:{current:number;pageCount:number;onChange:(p:number)=>void}){
 return <nav className="pl-pages" aria-label="Pagination">
  <button type="button" aria-label="Previous page" disabled={current===1} onClick={()=>onChange(current-1)}><LeftOutlined aria-hidden="true"/></button>
  {Array.from({length:pageCount},(_,i)=>i+1).map(n=><button type="button" key={n} className={n===current?'active':''} aria-current={n===current?'page':undefined} onClick={()=>onChange(n)}>{n}</button>)}
  <button type="button" aria-label="Next page" disabled={current===pageCount} onClick={()=>onChange(current+1)}><RightOutlined aria-hidden="true"/></button>
 </nav>
}
