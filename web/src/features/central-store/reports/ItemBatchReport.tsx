import {ReportQueryStatus,reportDataLabel} from './useServerReport';
import {Button,Card,Empty,Space,Table} from 'antd';
import {ArrowLeftOutlined} from '@ant-design/icons';
import {fmtDate,storeItems,storeMovements,type StockMovement} from '../storeData';
import {InfoPanel} from '../purchase/purchaseUi';
import {itemBatchRows,movementLabel,stockFilterText,type BatchRow,type ReportDoc} from './reportData';
import {ReportSummary} from './reportUi';
import {useStockStatement} from './StockStatementReport';
import type {StoreNav} from '../CentralStoreWorkspace';

export default function ItemBatchReport({itemId,go}:{itemId?:string;go:StoreNav}){
 const s=useStockStatement(itemId),f=s.applied;
 const item=storeItems.find(i=>i.id===itemId),row=s.remote.rows.find(r=>r.itemId===itemId);
 if(s.remote.loading||s.remote.error)return <ReportQueryStatus state={s.remote}/>;
 if(!item||!row)return <Card className="cs-card"><Empty description="Select an item from the Stock Statement."/><Button onClick={()=>go({view:'report-stock'})}>Back to Stock Statement</Button></Card>;
 const unit=row.unit,batches=itemBatchRows(item.id,f),moves=row.sources;
 const mapped=batches.reduce((n,b)=>n+(b.available??0),0);
 const reconciliation=mapped===row.closing?`All ${row.closing} recorded ${unit} are batch-mapped in this report snapshot.`:`Only ${mapped} of ${row.closing} recorded ${unit} are batch-mapped in this report snapshot; the remaining ${Math.abs(row.closing-mapped)} ${unit} require source batch reconciliation. Do not assign this difference to a batch without evidence.`;
 const meta=`${reportDataLabel()} · Opening ${fmtDate(f.opening)} · As of ${fmtDate(f.asOf)} · ${batches.length} ${batches.length===1?'result':'results'} · Generated ${s.stamp}`;
 const signed=(m:StockMovement)=>m.qtyIn?`+${m.qtyIn} ${unit}`:`−${m.qtyOut} ${unit}`;
 const doc:ReportDoc={key:'stock-item',title:`${item.name} — Item / Batch Stock Details`,meta,filters:stockFilterText({...f,itemId:item.id}),
  columns:[{key:'batch',title:'Batch'},{key:'receipt',title:'Receipt / Source'},{key:'expiry',title:'Expiry'},{key:'available',title:'Available Quantity'},{key:'age',title:'Age / Status'}],
  rows:batches.map(b=>({batch:b.batch,receipt:b.receipt,expiry:b.expiry?fmtDate(b.expiry):'Not recorded',available:b.available==null?'Unavailable':`${b.available} ${unit}`,age:`${b.age} / ${b.status}`})),
  notes:[reconciliation,...moves.map(m=>`${fmtDate(m.at)} · ${m.reference} / ${m.no} · ${movementLabel(m)} · ${signed(m)} · balance ${m.balance} ${unit}`)]};
 return <div className="cs-stack">
  <Space wrap><Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'report-stock'})}>Back to Stock Statement</Button></Space>
  <ReportSummary meta={meta} filters={stockFilterText({...f,itemId:item.id})} onOutput={()=>go({view:'report-output',report:doc,reportBack:{view:'report-stock-item',itemId:item.id}})}/>
  <InfoPanel title="Record and Reporting Context" rows={[
   ['Item / Category / Unit',`${item.id} / ${item.category} / ${unit}`],
   ['Selected scope',`${f.store} · opening ${fmtDate(f.opening)} / as of ${fmtDate(f.asOf)}`],
   ['Recorded balance / Available',`${row.closing} ${unit} / ${row.available} ${unit} as reported`],
   ['Minimum / Reorder level',`${item.minimum} ${unit} / ${item.reorder} ${unit}`],
   ['Separate balance detail','Reserved / quarantined / in-transit breakdown unavailable in this snapshot']
  ]}/>
  <Card className="cs-card" title="Batches">
   <Table className="cs-table" rowKey="batch" dataSource={batches} pagination={false} scroll={{x:760}} locale={{emptyText:item.batchTracked?'No batches recorded for this item.':'This item is not batch-tracked.'}} columns={[
    {title:'Batch',render:(_:unknown,b:BatchRow)=>b.mapped?<Button type="link" className="cs-underline" onClick={()=>go({view:'batch',itemId:item.id,batchId:b.batch})}>{b.batch}</Button>:b.batch},
    {title:'Receipt / Source',dataIndex:'receipt'},
    {title:'Expiry',render:(_:unknown,b:BatchRow)=>b.expiry?fmtDate(b.expiry):'Not recorded'},
    {title:'Available Quantity',render:(_:unknown,b:BatchRow)=>b.available==null?'Unavailable':`${b.available} ${unit}`},
    {title:'Age / Status',render:(_:unknown,b:BatchRow)=>`${b.age} / ${b.status}`}
   ]}/>
   <p className="cs-caption cs-table-note">{reconciliation}</p>
  </Card>
  <Card className="cs-card" title="Posted Movements">
   <Table className="cs-table" rowKey="id" dataSource={moves} pagination={false} scroll={{x:720}} locale={{emptyText:'No posted movements in the selected period.'}} columns={[
    {title:'Date',render:(_:unknown,m:StockMovement)=><Button type="link" className="cs-underline" onClick={()=>go({view:'movement-details',movementId:m.id})}>{fmtDate(m.at)}</Button>},
    {title:'Reference',render:(_:unknown,m:StockMovement)=>`${m.reference} / ${m.no}`},
    {title:'Movement',render:(_:unknown,m:StockMovement)=>movementLabel(m)},
    {title:'Quantity',render:(_:unknown,m:StockMovement)=>signed(m)},
    {title:'Balance',render:(_:unknown,m:StockMovement)=>`${m.balance} ${unit}`}
   ]}/>
   {storeMovements.some(m=>m.itemId===item.id&&m.at.slice(0,10)>f.asOf)&&<p className="cs-caption cs-table-note">Movements after the as-of date are excluded.</p>}
  </Card>
 </div>
}
