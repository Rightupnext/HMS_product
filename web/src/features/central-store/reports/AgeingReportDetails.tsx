import {Button,Card,Empty,Space,Table} from 'antd';
import {ArrowLeftOutlined} from '@ant-design/icons';
import {fmtDate,storeItems} from '../storeData';
import {InfoPanel} from '../purchase/purchaseUi';
import {ageBuckets,ageingFilterText,ageingRows,availableText,daysToExpiry,type AgeingRow} from './issueAgeingReports';
import type {ReportDoc} from './reportData';
import {ReportSummary} from './reportUi';
import {ageingMeta,useAgeingReport} from './AgeingReport';
import type {StoreNav} from '../CentralStoreWorkspace';
import {useServerReport,ReportQueryStatus} from './useServerReport';

export default function AgeingReportDetails({itemId,go}:{itemId?:string;go:StoreNav}){
 const s=useAgeingReport(),item=storeItems.find(i=>i.id===itemId);
 const f={...s.applied,itemId:itemId??'',category:'All categories'};
 const remote=useServerReport('ageing',f,s.stamp,()=>ageingRows(f));
 if(remote.loading||remote.error)return <ReportQueryStatus state={remote}/>;
 if(!item)return <Card className="cs-card"><Empty description="Select an item from the Stock Ageing Report."/><Button onClick={()=>go({view:'report-ageing',reportTab:'summary'})}>Back to Stock Ageing Report</Button></Card>;
 const rows=remote.rows,meta=ageingMeta(s,rows.length);
 const gaps=rows.filter(r=>r.age==null||r.available==null).map(r=>`${r.batch==='Not batch-tracked'?item.id:r.batch} ${r.age==null&&r.available==null?'receipt date and quantity':r.age==null?'receipt date':'quantity'} unavailable`);
 const near=rows.filter(r=>r.expiryStatus==='Near Expiry'||r.expiryStatus==='Expired').map(r=>{const d=daysToExpiry(r,f.asOf)!;return `${r.batch} ${d<0?`expired ${-d} days ago`:`expires in ${d} days`} as of ${fmtDate(f.asOf)}${r.available==null?'; quantity at risk and stock value cannot be calculated from the available snapshot':`; ${availableText(r)} at risk`}`});
 const note=`Ageing and expiry are independent.${near.length?' '+near.join('. ')+'.':' No near-expiry or expired batches for this item.'}`;
 const doc:ReportDoc={key:'ageing-item',title:`${item.name} — Item / Batch Ageing Details`,meta,filters:ageingFilterText(f),
  columns:[['batch','Batch'],['receipt','Posted Receipt Date'],['expiry','Expiry Date'],['available','Available'],['age','Age in Days'],['bucket','Bucket'],['status','Expiry Status']].map(([key,title])=>({key,title})),
  rows:rows.map(r=>({batch:r.batch,receipt:r.receipt?fmtDate(r.receipt):'Unavailable',expiry:r.expiry?fmtDate(r.expiry):'Not applicable',available:availableText(r),age:r.age??'Unavailable',bucket:r.bucket,status:r.expiryStatus})),notes:[note]};
 return <div className="cs-stack">
  <Space wrap><Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'report-ageing',reportTab:'summary'})}>Back to Stock Ageing Report</Button></Space>
  <ReportSummary meta={meta} filters={ageingFilterText(f)} onOutput={()=>go({view:'report-output',report:doc,reportBack:{view:'report-ageing-item',itemId:item.id}})}/>
  <InfoPanel title="Record and Reporting Context" rows={[
   ['Item / Store',`${item.id} / ${item.name} / ${f.store}`],
   ['Age Calculation Basis','Elapsed calendar days from posted GRN receipt date to selected as-of date'],
   ['As-of Date / Buckets',`${fmtDate(f.asOf)} · ${ageBuckets.map(b=>b.replace(' Days','').replace('More Than 180','>180')).join(' / ')} days`],
   ['Source Data Gap',gaps.length?`${gaps.join('; ')}; no age or stock value inferred.`:'None · every batch has a posted receipt date and recorded balance.']
  ]}/>
  <Card className="cs-card" title="Batches">
   <Table className="cs-table" rowKey="key" dataSource={rows} pagination={false} scroll={{x:900}} locale={{emptyText:'No batches recorded for this item.'}} columns={[
    {title:'Batch',render:(_:unknown,r:AgeingRow)=>r.mapped?<Button type="link" className="cs-underline" onClick={()=>go({view:'batch',itemId:item.id,batchId:r.batch})}>{r.batch}</Button>:r.batch},
    {title:'Posted Receipt Date',render:(_:unknown,r:AgeingRow)=>r.receipt?fmtDate(r.receipt):'Unavailable'},
    {title:'Expiry Date',render:(_:unknown,r:AgeingRow)=>r.expiry?fmtDate(r.expiry):'Not applicable'},
    {title:'Available',render:(_:unknown,r:AgeingRow)=>availableText(r)},
    {title:'Age in Days',render:(_:unknown,r:AgeingRow)=>r.age??'Unavailable'},
    {title:'Bucket',dataIndex:'bucket'},
    {title:'Expiry Status',dataIndex:'expiryStatus'}
   ]}/>
   <p className="cs-caption cs-table-note">{note}</p>
  </Card>
 </div>
}
