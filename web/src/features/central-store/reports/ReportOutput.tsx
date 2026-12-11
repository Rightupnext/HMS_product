import {Button,Card,Empty,Space} from 'antd';
import {DownloadOutlined,FileExcelOutlined,PrinterOutlined} from '@ant-design/icons';
import {hospital} from '../purchase/grnData';
import {downloadBlob,textPdf} from '../pdf';
import {toCsv,type ReportDoc} from './reportData';
import type {StoreNav,StoreTarget} from '../CentralStoreWorkspace';

const fileName=(doc:ReportDoc,ext:string)=>`${doc.title.replace(/[^A-Za-z0-9]+/g,'-').replace(/^-|-$/g,'')}.${ext}`;
export function reportOutputActions(doc:ReportDoc|undefined,back:StoreTarget|undefined,go:StoreNav){
 if(!doc)return null;
 const pdf=()=>downloadBlob(textPdf([hospital.name,doc.title.toUpperCase(),doc.meta,`Applied filters: ${doc.filters}`,'',doc.columns.map(c=>c.title).join(' | '),...doc.rows.map(r=>doc.columns.map(c=>String(r[c.key]??'')).join(' | ')),'',...doc.notes,'','Read-only filtered report - source records remain unchanged.']),fileName(doc,'pdf'));
 // A UTF-8 BOM lets Excel read the ₹ and − characters correctly.
 const csv=()=>downloadBlob(new Blob(['﻿'+toCsv(doc)],{type:'text/csv;charset=utf-8'}),fileName(doc,'csv'));
 return <Space wrap><Button onClick={()=>go(back??{view:'reports'})}>View Report</Button><Button type="primary" icon={<PrinterOutlined aria-hidden="true"/>} onClick={()=>window.print()}>Print</Button><Button icon={<DownloadOutlined aria-hidden="true"/>} onClick={pdf}>Download PDF</Button><Button icon={<FileExcelOutlined aria-hidden="true"/>} onClick={csv}>Export Excel / CSV</Button></Space>;
}

export default function ReportOutput({doc,back,go}:{doc?:ReportDoc;back?:StoreTarget;go:StoreNav}){
 if(!doc)return <Card className="cs-card"><Empty description="Generate a report first, then open its output."/><Button onClick={()=>go({view:'reports'})}>Back to Store Reports</Button></Card>;
 return <div className="cs-stack">
  <article className="cs-grn-doc cs-report-doc cs-print-area" aria-label={`${doc.title} report output`}>
   <header><div className="cs-doc-brand"><span className="cs-doc-logo">Logo</span><div><strong>{hospital.name}</strong><strong className="cs-doc-report-title">{doc.title.toUpperCase()}</strong></div></div></header>
   <p className="cs-doc-small">{doc.meta}</p>
   <p className="cs-doc-small">Applied filters: {doc.filters}</p>
   <table><thead><tr>{doc.columns.map(c=><th key={c.key}>{c.title}</th>)}</tr></thead><tbody>{doc.rows.length?doc.rows.map((r,i)=><tr key={i}>{doc.columns.map(c=><td key={c.key}>{r[c.key]}</td>)}</tr>):<tr><td colSpan={doc.columns.length}>No records match the applied filters.</td></tr>}</tbody></table>
   {doc.notes.map((n,i)=><p key={i} className="cs-doc-small">{n}</p>)}
   <footer><span>Page 1 of 1</span><span>Read-only filtered report · source records remain unchanged</span></footer>
  </article>
  <p className="cs-caption">Only this selected report and its applicable filtered data are included. Print opens the printer-friendly document; PDF and spreadsheet exports are separate outputs.</p>
  <Space wrap><Button onClick={()=>go(back??{view:'reports'})}>Back to Report</Button></Space>
 </div>
}
