import {Button,Card,Empty,Space,Table} from 'antd';
import {ArrowLeftOutlined} from '@ant-design/icons';
import {fmtDate,ledgerType,storeBatches,storeMovements} from '../storeData';
import {InfoPanel} from '../purchase/purchaseUi';
import type {PurchaseStore} from '../purchase/usePurchaseStore';
import {fmtDateTime,itemOf,unitOf} from './txData';
import {hospitalCaption} from './txUi';
import type {TransactionStore} from './useTransactionStore';
import type {AdjustmentStore} from './useAdjustmentStore';
import type {StoreNav,StoreTarget} from '../CentralStoreWorkspace';

export default function StockMovementDetails({movementId,purchase,store,adjustments,go}:{movementId?:string;purchase:PurchaseStore;store:TransactionStore;adjustments:AdjustmentStore;go:StoreNav}){
 const m=storeMovements.find(x=>x.id===movementId);
 if(!m)return <Card className="cs-card"><Empty description="Posted movement not found."/><Button onClick={()=>go({view:'movements'})}>Back to Stock Movement</Button></Card>;
 const item=itemOf(m.itemId),unit=unitOf(m.itemId),previous=m.balance-m.qtyIn+m.qtyOut;
 const expiry=m.expiry??storeBatches.find(b=>b.itemId===m.itemId&&b.id===m.batch)?.expiry;
 // Only source documents present in the demo records can be opened.
 const related:{label:string;target:StoreTarget}|undefined=m.type==='Stock Receipt (GRN)'?(purchase.grns.some(g=>g.id===m.reference)?{label:'View Related GRN',target:{view:'grn-details',grnId:m.reference}}:undefined)
  :m.type==='Stock Issue'?(store.issues.some(i=>i.id===m.reference)?{label:'View Related Issue',target:{view:'issue-details',issueId:m.reference}}:undefined)
  :m.type==='Issue Return'?(store.returns.some(r=>r.id===m.reference)?{label:'View Related Return',target:{view:'return-details',returnId:m.reference}}:undefined)
  :adjustments.adjustments.some(a=>a.id===m.reference)?{label:'View Related Adjustment',target:{view:'adjustment-details',adjustmentId:m.reference}}:undefined;
 const source:[string,string]=m.type==='Stock Receipt (GRN)'?['Source purchase',m.sourceRef?`${m.sourceRef} · accepted receipt only`:'Purchase order not in demo records']
  :m.type==='Stock Issue'?['Source indent',m.sourceRef?`${m.sourceRef} · confirmed issue`:'Indent not recorded']
  :m.type==='Issue Return'?['Source issue',m.sourceRef?`${m.sourceRef} · accepted usable quantity only`:'Issue not recorded']
  :['Source adjustment',`${m.reference} · approved and posted`];
 return <div className="cs-stack">
  <p className="cs-caption">{hospitalCaption}</p>
  <Space wrap><Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'movements'})}>Back to Stock Movement</Button>{related&&<Button type="primary" onClick={()=>go(related.target)}>{related.label}</Button>}</Space>
  <InfoPanel title="Transaction Reference" rows={[
   ['Movement type / Reference',`${ledgerType(m)} / ${m.reference}`],
   ['Transaction date / Staff',`${fmtDate(m.at)}, ${m.at.slice(11,16)} / ${m.by}`],
   ['Item / Code',`${item?.name} / ${m.itemId}`],
   ['Batch / Expiry',item?.batchTracked?`${m.batch??'Not recorded'} / ${expiry?fmtDate(expiry):'Not recorded'}`:'Not applicable · item not batch-tracked'],
   ['Store location',m.location??'Central Store'],
   source
  ]}/>
  <Card className="cs-card" title="Quantity">
   <Table className="cs-table" rowKey="id" dataSource={[m]} pagination={false} scroll={{x:640}} columns={[
    {title:'Previous Balance',render:()=>previous},
    {title:'Quantity In',dataIndex:'qtyIn'},
    {title:'Quantity Out',dataIndex:'qtyOut'},
    {title:'Balance After',dataIndex:'balance'},
    {title:'Unit',render:()=>unit}
   ]}/>
  </Card>
  <InfoPanel title="Remarks and Audit History" rows={[
   ['Remarks',m.remarks],
   ['Recorded by / Timestamp',`${m.by} / ${fmtDateTime(m.at).replace(' · ',', ')}`],
   ['Source traceability',[m.reference,m.sourceRef,`inventory movement ${m.no}`].filter(Boolean).join(' → ')],
   ['Correction policy','Keep this record unchanged. Any authorized correction creates a separate auditable transaction.']
  ]}/>
 </div>
}
