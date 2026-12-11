import {Button,Card,Empty,Space,Table} from 'antd';
import {ArrowLeftOutlined} from '@ant-design/icons';
import dayjs from 'dayjs';
import {fmtDate,storeItems} from '../storeData';
import {money,type PurchaseOrder} from '../purchase/purchaseData';
import {InfoPanel} from '../purchase/purchaseUi';
import {unitOf,vendorCodes} from '../purchase/grnData';
import type {PurchaseStore} from '../purchase/usePurchaseStore';
import {approvalLabel,deliveryStatus,poFigures,vendorFilterText,vendorItems,vendorRows} from './purchaseReports';
import type {ReportDoc} from './reportData';
import {ReportSummary} from './reportUi';
import {useVendorReport,vendorMeta} from './VendorReport';
import type {StoreNav} from '../CentralStoreWorkspace';

type ItemRow=ReturnType<typeof vendorItems>[number];

export default function VendorReportDetails({vendor,store,go}:{vendor?:string;store:PurchaseStore;go:StoreNav}){
 const s=useVendorReport(),row=vendorRows(store.pos,store.grns,{...s.applied,supplier:vendor??''}).find(r=>r.vendor===vendor);
 if(!row)return <Card className="cs-card"><Empty description="No purchase orders for this vendor in the applied filters."/><Button onClick={()=>go({view:'report-vendor',reportTab:'summary'})}>Back to Vendor-wise Purchase Report</Button></Card>;
 const items=vendorItems(row.pos,store.grns),name=(id:string)=>storeItems.find(i=>i.id===id)?.name??id,f=s.applied;
 const meta=vendorMeta(s,row.pos.length),note='Same source and value basis as Purchase Report. Received values are accepted posted quantities at recorded PO rates/tax; this report does not rate supplier performance.';
 const doc:ReportDoc={key:'vendor-detail',title:`${row.vendor} — Vendor Purchase Details`,meta,filters:vendorFilterText(f),
  columns:[['po','PO Number'],['date','PO Date'],['ordered','Ordered Value'],['received','Received Value'],['pending','Pending Value'],['status','Delivery / Approval']].map(([key,title])=>({key,title})),
  rows:row.pos.map(p=>{const x=poFigures(p,store.grns);return {po:p.id,date:fmtDate(p.date),ordered:money(x.ordered),received:money(x.received),pending:money(x.pending),status:`${deliveryStatus(p,store.grns)} / ${approvalLabel(p)}`}}),
  notes:[note,...items.map(i=>`${name(i.itemId)} / ${i.itemId}: ordered ${i.ordered} ${unitOf(i.itemId)}, posted accepted ${i.accepted}, pending ${i.pending}, received value ${money(i.value)}`)]};
 return <div className="cs-stack">
  <Space wrap><Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'report-vendor',reportTab:'summary'})}>Back to Vendor-wise Purchase Report</Button></Space>
  <ReportSummary meta={meta} filters={vendorFilterText(f)} onOutput={()=>go({view:'report-output',report:doc,reportBack:{view:'report-vendor-details',vendor:row.vendor}})}/>
  <InfoPanel title="Record and Reporting Context" rows={[
   ['Vendor / Current Master Code',`${row.vendor} / ${vendorCodes[row.vendor]??'—'}`],
   ['Contact Details','Unavailable in the selected source snapshot'],
   ['Reporting Scope',`${dayjs(f.from).format('DD')}–${fmtDate(f.to)} · ${f.category} · Central Store`],
   ['Ordered / Received / Pending',`${money(row.ordered)} / ${money(row.received)} / ${money(row.pending)}`]
  ]}/>
  <Card className="cs-card" title="Purchase Orders">
   <Table className="cs-table" rowKey="id" dataSource={row.pos} pagination={false} scroll={{x:860}} columns={[
    {title:'PO Number',render:(_:unknown,p:PurchaseOrder)=><Button type="link" className="cs-underline" onClick={()=>go({view:'report-po-details',poId:p.id})}>{p.id}</Button>},
    {title:'PO Date',render:(_:unknown,p:PurchaseOrder)=>fmtDate(p.date)},
    {title:'Ordered Value',render:(_:unknown,p:PurchaseOrder)=>money(poFigures(p,store.grns).ordered)},
    {title:'Received Value',render:(_:unknown,p:PurchaseOrder)=>money(poFigures(p,store.grns).received)},
    {title:'Pending Value',render:(_:unknown,p:PurchaseOrder)=>money(poFigures(p,store.grns).pending)},
    {title:'Delivery / Approval',render:(_:unknown,p:PurchaseOrder)=>`${deliveryStatus(p,store.grns)} / ${approvalLabel(p)}`}
   ]}/>
   <p className="cs-caption cs-table-note">{note}</p>
  </Card>
  <Card className="cs-card" title="Items">
   <Table className="cs-table" rowKey="itemId" dataSource={items} pagination={false} scroll={{x:760}} columns={[
    {title:'Item / Code',render:(_:unknown,i:ItemRow)=><Button type="link" className="cs-underline" onClick={()=>go({view:'report-stock-item',itemId:i.itemId})}>{name(i.itemId)} / {i.itemId}</Button>},
    {title:'Ordered',render:(_:unknown,i:ItemRow)=>`${i.ordered} ${unitOf(i.itemId)}`},
    {title:'Posted Accepted',render:(_:unknown,i:ItemRow)=>`${i.accepted} ${unitOf(i.itemId)}`},
    {title:'Pending',render:(_:unknown,i:ItemRow)=>`${i.pending} ${unitOf(i.itemId)}`},
    {title:'Received Value',render:(_:unknown,i:ItemRow)=>money(i.value)}
   ]}/>
  </Card>
 </div>
}
