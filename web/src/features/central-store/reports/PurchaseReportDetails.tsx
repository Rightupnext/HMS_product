import {Button,Card,Empty,Space,Table} from 'antd';
import {ArrowLeftOutlined} from '@ant-design/icons';
import {fmtDate,storeItems} from '../storeData';
import {lineTotal,money,poTotals,type PoLine} from '../purchase/purchaseData';
import {InfoPanel} from '../purchase/purchaseUi';
import {isPosted,sumBy,unitOf,type Grn} from '../purchase/grnData';
import type {PurchaseStore} from '../purchase/usePurchaseStore';
import {approvalLabel,deliveryStatus,lineReceived,poFigures,purchaseFilterText} from './purchaseReports';
import type {ReportDoc} from './reportData';
import {ReportSummary} from './reportUi';
import {purchaseMeta,usePurchaseReport} from './PurchaseReport';
import type {StoreNav} from '../CentralStoreWorkspace';

export default function PurchaseReportDetails({poId,store,go}:{poId?:string;store:PurchaseStore;go:StoreNav}){
 const s=usePurchaseReport(),po=store.pos.find(p=>p.id===poId);
 if(!po)return <Card className="cs-card"><Empty description="Purchase order not found in the report records."/><Button onClick={()=>go({view:'report-purchase',reportTab:'summary'})}>Back to Purchase Report</Button></Card>;
 const f=poFigures(po,store.grns),t=poTotals(po.items),grns=store.grns.filter(g=>g.poId===po.id).sort((a,b)=>a.id.localeCompare(b.id));
 const name=(id:string)=>storeItems.find(i=>i.id===id)?.name??id;
 const meta=purchaseMeta(s,grns.length);
 const formula=`Subtotal ${money(t.subtotal)} − discount ${money(t.discount)} + recorded PO tax ${money(t.tax)} = ${money(t.grand)}. Received value uses accepted posted receipts only; invoice approval and payment are separate.`;
 const posting=(g:Grn)=>isPosted(g)?'Posted · included':`${g.status} · excluded`;
 const doc:ReportDoc={key:'po-detail',title:`${po.id} — Purchase Order Details`,meta,filters:purchaseFilterText(s.applied),
  columns:[['item','Item / Code'],['ordered','Ordered'],['price','Unit Price'],['discount','Discount'],['tax','Recorded Tax'],['total','Line Total'],['received','Posted Received'],['pending','Pending']].map(([key,title])=>({key,title})),
  rows:po.items.map(l=>{const r=lineReceived(po,l,store.grns),u=unitOf(l.itemId);return {item:`${name(l.itemId)} / ${l.itemId}`,ordered:`${l.ordered} ${u}`,price:money(l.unitPrice),discount:money(l.discount),tax:`${l.taxPct}%`,total:money(lineTotal(l)),received:`${r.qty} ${u}`,pending:`${r.pending} ${u}`}}),
  notes:[formula,...grns.map(g=>`${g.id} · ${fmtDate(g.at)} · ${sumBy(g.lines,'accepted')}${isPosted(g)?'':' proposed'} · ${posting(g)}`)]};
 return <div className="cs-stack">
  <Space wrap><Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'report-purchase',reportTab:'summary'})}>Back to Purchase Report</Button></Space>
  <ReportSummary meta={meta} filters={purchaseFilterText(s.applied)} onOutput={()=>go({view:'report-output',report:doc,reportBack:{view:'report-po-details',poId:po.id}})}/>
  <InfoPanel title="Record and Reporting Context" rows={[
   ['Supplier / Linked Request',`${po.vendor} / ${po.linkedPr??'Manual PO'}`],
   ['PO / Expected Delivery',`${fmtDate(po.date)} / ${fmtDate(po.expected)}`],
   ['Store / Payment Terms',`${po.location} / ${po.paymentTerms}`],
   ['Delivery / Approval',`${deliveryStatus(po,store.grns)} / ${approvalLabel(po)}${po.status==='Sent to Vendor'?'; sent to vendor':''}`],
   ['Ordered / Received / Pending Value',`${money(f.ordered)} / ${money(f.received)} / ${money(f.pending)} · recorded PO tax basis`]
  ]}/>
  <Card className="cs-card" title="Order Lines">
   <Table className="cs-table" rowKey="itemId" dataSource={po.items} pagination={false} scroll={{x:980}} columns={[
    {title:'Item / Code',render:(_:unknown,l:PoLine)=><Button type="link" className="cs-underline" onClick={()=>go({view:'report-stock-item',itemId:l.itemId})}>{name(l.itemId)} / {l.itemId}</Button>},
    {title:'Ordered',render:(_:unknown,l:PoLine)=>`${l.ordered} ${unitOf(l.itemId)}`},
    {title:'Unit Price',render:(_:unknown,l:PoLine)=>money(l.unitPrice)},
    {title:'Discount',render:(_:unknown,l:PoLine)=>money(l.discount)},
    {title:'Recorded Tax',render:(_:unknown,l:PoLine)=>`${l.taxPct}%`},
    {title:'Line Total',render:(_:unknown,l:PoLine)=>money(lineTotal(l))},
    {title:'Posted Received',render:(_:unknown,l:PoLine)=>`${lineReceived(po,l,store.grns).qty} ${unitOf(l.itemId)}`},
    {title:'Pending',render:(_:unknown,l:PoLine)=>`${lineReceived(po,l,store.grns).pending} ${unitOf(l.itemId)}`}
   ]}/>
   <p className="cs-caption cs-table-note">{formula}</p>
  </Card>
  <Card className="cs-card" title="Goods Receipts">
   <Table className="cs-table" rowKey="id" dataSource={grns} pagination={false} scroll={{x:720}} locale={{emptyText:'No goods receipts recorded against this purchase order.'}} columns={[
    {title:'GRN Reference',render:(_:unknown,g:Grn)=><Button type="link" className="cs-underline" onClick={()=>go({view:'report-grn-details',grnId:g.id})}>{g.id}</Button>},
    {title:'Receipt Date',render:(_:unknown,g:Grn)=>fmtDate(g.at)},
    {title:'Acceptance',render:(_:unknown,g:Grn)=>`${sumBy(g.lines,'accepted')}${isPosted(g)?'':' proposed'}`},
    {title:'Posting Status',render:(_:unknown,g:Grn)=>posting(g)}
   ]}/>
  </Card>
 </div>
}
