import {App,Button,Card,Empty,Space,Table,Tag} from 'antd';
import {ArrowLeftOutlined,EditOutlined,InboxOutlined} from '@ant-design/icons';
import {fmtDate} from '../storeData';
import {itemOf,lineTotal,money,poTotals,qtyText,unitOf,type PoLine,type PurchaseOrder} from './purchaseData';
import {acceptedFor,grnColor,inspected,isPosted,itemTotal,receivablePo,sumBy,type Grn} from './grnData';
import {ActivityTable,InfoPanel} from './purchaseUi';
import type {PurchaseStore} from './usePurchaseStore';
import type {StoreNav} from '../CentralStoreWorkspace';

export default function PurchaseOrderDetails({po,store,go}:{po?:PurchaseOrder;store:PurchaseStore;go:StoreNav}){
 const {modal}=App.useApp();
 if(!po)return <Card className="cs-card"><Empty description="Purchase order not found."/><Button onClick={()=>go({view:'purchase-orders'})}>Back to Purchase Orders</Button></Card>;
 const grns=store.grns.filter(g=>g.poId===po.id).sort((a,b)=>a.id.localeCompare(b.id)),totals=poTotals(po.items);
 const accepted=(l:PoLine)=>acceptedFor(store.grns,po.id,l.itemId);
 const current=grns.find(g=>(g.status==='Under Verification'||g.status==='Pending Approval')&&g.lines.every(inspected));
 const advance=(to:'Pending Approval'|'Approved'|'Sent to Vendor',text:string)=>modal.confirm({title:`${text}?`,content:`${po.id} · ${po.vendor}. Ordering does not increase inventory.`,okText:text,onOk:()=>store.advancePo(po.id,to)});
 const lineAccepted=(g:Grn)=>sumBy(g.lines,'accepted');
 return <div className="cs-stack">
  <Space wrap>
   <Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'purchase-orders'})}>Back to Purchase Orders</Button>
   {receivablePo(po,store.grns)&&<Button type="primary" icon={<InboxOutlined aria-hidden="true"/>} onClick={()=>go({view:'grn-create',poId:po.id})}>Record Goods Receipt</Button>}
   {grns.length>0&&<Button onClick={()=>document.getElementById('cs-po-grns')?.scrollIntoView({behavior:'smooth'})}>View GRNs</Button>}
   {po.status==='Draft'&&<><Button icon={<EditOutlined aria-hidden="true"/>} onClick={()=>go({view:'po-edit',poId:po.id})}>Edit Draft</Button><Button type="primary" onClick={()=>advance('Pending Approval','Submit for Approval')}>Submit for Approval</Button></>}
   {po.status==='Pending Approval'&&<Button type="primary" onClick={()=>advance('Approved','Approve Purchase Order')}>Approve Purchase Order</Button>}
   {po.status==='Approved'&&<Button type="primary" onClick={()=>advance('Sent to Vendor','Send to Vendor')}>Send to Vendor</Button>}
  </Space>
  <InfoPanel title="Order and Vendor Details" rows={[
   ['Vendor',`${po.vendor} · Existing Vendor Master`],
   ['Linked Purchase Request',po.linkedPr?`${po.linkedPr} · Approved`:'Manual PO'],
   ['Order / Expected Delivery',`${fmtDate(po.date)} / ${fmtDate(po.expected)}`],
   ['Delivery Location / Payment Terms',`${po.location} / ${po.paymentTerms}`],
   ['Order Total',money(totals.grand)],
   ['Notes',po.notes||'Not recorded']
  ]}/>
  <Card className="cs-card" title="Order Items">
   <Table className="cs-table" rowKey="itemId" dataSource={po.items} pagination={false} scroll={{x:900}} columns={[
    {title:'Item / Code',render:(_:unknown,l:PoLine)=>`${itemOf(l.itemId)?.name??l.itemId} · ${l.itemId}`},
    {title:'Ordered Qty',dataIndex:'ordered'},
    {title:'Accepted Received',render:(_:unknown,l:PoLine)=>accepted(l)},
    {title:'Pending Qty',render:(_:unknown,l:PoLine)=>Math.max(0,l.ordered-accepted(l))},
    {title:'Unit',render:(_:unknown,l:PoLine)=>itemOf(l.itemId)?.unit??'—'},
    {title:'Unit Price',render:(_:unknown,l:PoLine)=>money(l.unitPrice)},
    {title:'Tax',render:(_:unknown,l:PoLine)=>`${l.taxPct}%`},
    {title:'Line Total',render:(_:unknown,l:PoLine)=>money(lineTotal(l))}
   ]}/>
   <p className="cs-caption cs-table-note">Pending = Ordered − accepted quantities from posted GRNs. Pending verification GRNs do not count as received stock.</p>
  </Card>
  {current&&<Card className="cs-card" title="Receipt Status — within this purchase order">
   <Table className="cs-table" rowKey="itemId" dataSource={po.items} pagination={false} scroll={{x:760}} columns={[
    {title:'Item',render:(_:unknown,l:PoLine)=>itemOf(l.itemId)?.name??l.itemId},
    {title:'Ordered',render:(_:unknown,l:PoLine)=>`${l.ordered} ${unitOf(l.itemId)}`},
    {title:'Previously Accepted',render:(_:unknown,l:PoLine)=>`${accepted(l)} ${unitOf(l.itemId)}`},
    {title:'Current GRN Accepted*',render:(_:unknown,l:PoLine)=>`${itemTotal(current.lines,l.itemId,'accepted')} ${unitOf(l.itemId)} proposed`},
    {title:'Outstanding After Posting*',render:(_:unknown,l:PoLine)=>`${Math.max(0,l.ordered-accepted(l)-itemTotal(current.lines,l.itemId,'accepted'))} ${unitOf(l.itemId)}`}
   ]}/>
   <p className="cs-caption cs-table-note">*{current.id} is {current.status.toLowerCase()}. The current posted outstanding quantities remain {qtyText(po.items.map(l=>({itemId:l.itemId,qty:l.ordered-accepted(l)})))} until posting succeeds.</p>
  </Card>}
  <Card className="cs-card" title="Goods Receipts" id="cs-po-grns">
   <Table className="cs-table" rowKey="id" dataSource={grns} pagination={false} scroll={{x:760}} locale={{emptyText:'No goods receipts recorded against this purchase order.'}} columns={[
    {title:'GRN Reference',dataIndex:'id',render:(v:string)=><strong>{v}</strong>},
    {title:'Receipt Date',render:(_:unknown,g:Grn)=>fmtDate(g.at)},
    {title:'Accepted Quantity',render:(_:unknown,g:Grn)=>!g.lines.every(inspected)?'Pending verification':lineAccepted(g)+(isPosted(g)?'':' · Proposed')},
    {title:'Status',render:(_:unknown,g:Grn)=><Tag color={grnColor[g.status]}>{g.status}</Tag>},
    {title:'Action',render:(_:unknown,g:Grn)=><Button type="link" onClick={()=>go({view:'grn-details',grnId:g.id})}>View GRN</Button>}
   ]}/>
  </Card>
  <InfoPanel title="Price Summary" rows={[['Subtotal / Discount',`${money(totals.subtotal)} / ${money(totals.discount)}`],['Tax / Grand Total',`${money(totals.tax)} / ${money(totals.grand)}`]]}/>
  <ActivityTable rows={po.activity}/>
 </div>
}
