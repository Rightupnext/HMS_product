import {Button,Card,Empty,Space,Table} from 'antd';
import {ArrowLeftOutlined} from '@ant-design/icons';
import {fmtDate,storeItems,type StockMovement} from '../storeData';
import {InfoPanel} from '../purchase/purchaseUi';
import type {TransactionStore} from '../transactions/useTransactionStore';
import {consumptionFilterText,consumptionRows,inclusiveDays,itemMovements,periodLabel} from './consumptionReports';
import type {ReportDoc} from './reportData';
import {ReportSummary} from './reportUi';
import {consumptionMeta,useConsumptionReport} from './ConsumptionReport';
import type {StoreNav} from '../CentralStoreWorkspace';
import {useServerReport,ReportQueryStatus} from './useServerReport';

export default function ConsumptionReportDetails({itemId,store,go}:{itemId?:string;store:TransactionStore;go:StoreNav}){
 const s=useConsumptionReport(),item=storeItems.find(i=>i.id===itemId);
 const f={...s.applied,itemId:itemId??'',category:'All categories'};
 const remote=useServerReport('consumption',f,s.stamp,()=>consumptionRows(store.issues,store.returns,f));
 if(remote.loading||remote.error)return <ReportQueryStatus state={remote}/>;
 const row=remote.rows[0];
 if(!item||!row)return <Card className="cs-card"><Empty description="No recorded usage for this item in the applied filters."/><Button onClick={()=>go({view:'report-consumption',reportTab:'summary'})}>Back to Consumption Analysis</Button></Card>;
 const moves=itemMovements(item.id,f),days=inclusiveDays(f),u=row.unit,meta=consumptionMeta(s,moves.length);
 const qty=(n:number)=>n?`${n} ${u}`:'—';
 const note='Net usage = issues − accepted returns in the selected item/department scope. Opening, receipts and closing here are store balances, not departmental physical stock counts.';
 const doc:ReportDoc={key:'consumption-item',title:`${item.name} — Item-wise Recorded Usage`,meta,filters:consumptionFilterText(f),
  columns:[['date','Date'],['ref','Reference'],['received','Quantity Received'],['issued','Quantity Issued'],['returned','Accepted Return'],['balance','Recorded Balance']].map(([key,title])=>({key,title})),
  rows:moves.map(m=>({date:fmtDate(m.at),ref:m.reference,received:m.type==='Stock Receipt (GRN)'?qty(m.qtyIn):'—',issued:m.type==='Stock Issue'?qty(m.qtyOut):'—',returned:m.type==='Issue Return'?qty(m.qtyIn):'—',balance:`${m.balance} ${u}`})),notes:[note]};
 return <div className="cs-stack">
  <Space wrap><Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'report-consumption',reportTab:'summary'})}>Back to Consumption Analysis</Button></Space>
  <ReportSummary meta={meta} filters={consumptionFilterText(f)} onOutput={()=>go({view:'report-output',report:doc,reportBack:{view:'report-consumption-item',itemId:item.id}})}/>
  <InfoPanel title="Record and Reporting Context" rows={[
   ['Item / Scope',`${item.id} / ${item.name} · ${f.store} · ${f.department==='All departments'?'all departments':f.department}`],
   ['Period / Inclusive Days',`${periodLabel(f)} / ${days} days`],
   ['Confirmed Issues / Accepted Returns',`${row.issued} ${u} / ${row.returned} ${u}`],
   ['Net Recorded Usage / Average',`${row.net} ${u} / ${row.average} ${u} per 30-day normalized month`],
   ['Interpretation','Actual clinical use or wastage unavailable. Issue transactions are the recorded usage proxy.']
  ]}/>
  <Card className="cs-card" title="Recorded Movements">
   <Table className="cs-table" rowKey="id" dataSource={moves} pagination={false} scroll={{x:860}} locale={{emptyText:'No posted movements in the selected period.'}} columns={[
    {title:'Date',render:(_:unknown,m:StockMovement)=><Button type="link" className="cs-underline" onClick={()=>go({view:'movement-details',movementId:m.id})}>{fmtDate(m.at)}</Button>},
    {title:'Reference',dataIndex:'reference'},
    {title:'Quantity Received',render:(_:unknown,m:StockMovement)=>m.type==='Stock Receipt (GRN)'?qty(m.qtyIn):'—'},
    {title:'Quantity Issued',render:(_:unknown,m:StockMovement)=>m.type==='Stock Issue'?qty(m.qtyOut):'—'},
    {title:'Accepted Return',render:(_:unknown,m:StockMovement)=>m.type==='Issue Return'?qty(m.qtyIn):'—'},
    {title:'Recorded Balance',render:(_:unknown,m:StockMovement)=>`${m.balance} ${u}`}
   ]}/>
   <p className="cs-caption cs-table-note">{note}</p>
  </Card>
 </div>
}
