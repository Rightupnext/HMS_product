import {reportDataLabel} from './useServerReport';
import {Button,Card,Empty,Space,Table} from 'antd';
import {ArrowLeftOutlined} from '@ant-design/icons';
import {fmtDate} from '../storeData';
import {qtyText} from '../purchase/purchaseData';
import {InfoPanel} from '../purchase/purchaseUi';
import {fmtStampFull,isPosted,itemOf,locationCode,outstandingFor,sumBy,unitOf,vendorCodes,type GrnAllocation} from '../purchase/grnData';
import type {PurchaseStore} from '../purchase/usePurchaseStore';
import {grnFilterText,type ReportDoc} from './reportData';
import {ReportSummary} from './reportUi';
import {useGrnReport} from './GrnReport';
import type {StoreNav} from '../CentralStoreWorkspace';

const qty=(n:number|undefined,itemId:string)=>n==null?'Pending':`${n} ${unitOf(itemId)}`;

export default function GrnReportDetails({grnId,store,go}:{grnId?:string;store:PurchaseStore;go:StoreNav}){
 const r=useGrnReport(store),g=store.grns.find(x=>x.id===grnId);
 if(!g)return <Card className="cs-card"><Empty description="GRN not found in the report records."/><Button onClick={()=>go({view:'report-grn',reportTab:'summary'})}>Back to GRN Reports</Button></Card>;
 const po=store.pos.find(p=>p.id===g.poId),posted=isPosted(g);
 const meta=`${reportDataLabel()} · ${r.meta(g.lines.length).split(' · ').slice(1).join(' · ')}`;
 const pending=po?qtyText(po.items.map(i=>({itemId:i.itemId,qty:outstandingFor(po,store.grns,i.itemId)}))):'';
 const allocation=`${posted?'Posted':'Proposed'} allocation${posted?'':' only'}: ${sumBy(g.lines,'delivered')} delivered = ${sumBy(g.lines,'accepted')} accepted + ${sumBy(g.lines,'rejected')} rejected + ${sumBy(g.lines,'quarantined')} quarantined. ${posted?'Accepted quantities entered usable inventory at posting.':'Only eligible acceptance enters usable inventory after authorized posting.'}${po?` Current PO pending: ${pending}.`:''}`;
 const events=[...g.activity.map(a=>({key:a.at+a.activity,at:fmtStampFull(a.at),event:a.activity,user:a.staff,effect:a.details})),...(posted?[]:[{key:'current',at:'Current snapshot',event:g.status,user:'Not yet finalized',effect:'No posting reference; approval pending'}])];
 const doc:ReportDoc={key:'grn-detail',title:`${g.id} — Details / Receipt View`,meta,filters:grnFilterText(r.applied),
  columns:[{key:'line',title:'Item / Batch'},{key:'delivered',title:'Delivered'},{key:'accepted',title:'Accepted'},{key:'rejected',title:'Rejected'},{key:'quarantined',title:'Quarantined'},{key:'expiry',title:'Expiry'},{key:'notes',title:'Inspection Remarks'}],
  rows:g.lines.map(l=>({line:`${l.itemId} / ${l.batch||'Untracked'}`,delivered:qty(l.delivered,l.itemId),accepted:qty(l.accepted,l.itemId),rejected:qty(l.rejected,l.itemId),quarantined:qty(l.quarantined,l.itemId),expiry:l.expiry?fmtDate(l.expiry):'Not applicable',notes:l.notes||'—'})),
  notes:[allocation,...events.map(e=>`${e.at} · ${e.event} · ${e.user} · ${e.effect}`)]};
 return <div className="cs-stack">
  <Space wrap><Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'report-grn',reportTab:'summary'})}>Back to GRN Reports</Button></Space>
  <ReportSummary meta={meta} filters={grnFilterText(r.applied)} onOutput={()=>go({view:'report-output',report:doc,reportBack:{view:'report-grn-details',grnId:g.id}})}/>
  <InfoPanel title="Record and Reporting Context" rows={[
   ['Receipt / Status',`${g.type==='Against PO'?'GRN Against PO':'Direct GRN'} · ${g.status} · ${posted?'POSTED':'NOT POSTED'}`],
   ['Receipt / Supplier',`${fmtStampFull(g.at)} / ${g.vendor} (${vendorCodes[g.vendor]??'—'})`],
   ['PO / Store / Location',`${g.poId??'None · Direct GRN'} / ${g.store} / ${locationCode(g.location)}`],
   ['Challan / Supplier Invoice',`${g.challan||'Not recorded'}${g.challanDate?', '+fmtDate(g.challanDate):''} / ${g.invoiceNo?`Invoice ${g.invoiceNo}`:'Supplier invoice not provided'}`],
   ['Created / Verified / Approval',`${g.receivedBy}, ${fmtStampFull(g.createdAt)} / ${g.verifiedBy??'In progress'} / ${posted?`Approved by ${g.postedBy}`:'Not approved'}`]
  ]}/>
  <Card className="cs-card" title="Receipt Lines">
   <Table className="cs-table" rowKey={(l:GrnAllocation)=>l.itemId+l.batch} dataSource={g.lines} pagination={false} scroll={{x:900}} columns={[
    {title:'Item / Batch',render:(_:unknown,l:GrnAllocation)=><Button type="link" className="cs-underline" onClick={()=>go({view:'report-stock-item',itemId:l.itemId})}>{l.itemId} / {l.batch||'Untracked'}</Button>},
    {title:'Delivered',render:(_:unknown,l:GrnAllocation)=>qty(l.delivered,l.itemId)},
    {title:'Accepted',render:(_:unknown,l:GrnAllocation)=>qty(l.accepted,l.itemId)},
    {title:'Rejected',render:(_:unknown,l:GrnAllocation)=>qty(l.rejected,l.itemId)},
    {title:'Quarantined',render:(_:unknown,l:GrnAllocation)=>qty(l.quarantined,l.itemId)},
    {title:'Expiry',render:(_:unknown,l:GrnAllocation)=>l.expiry?fmtDate(l.expiry):'Not applicable'},
    {title:'Inspection Remarks',render:(_:unknown,l:GrnAllocation)=>l.notes||itemOf(l.itemId)?.name||'—'}
   ]}/>
   <p className="cs-caption cs-table-note">{allocation}</p>
  </Card>
  <Card className="cs-card" title="Receipt Events">
   <Table className="cs-table" rowKey="key" dataSource={events} pagination={false} scroll={{x:720}} columns={[
    {title:'Date / Time',render:(_:unknown,e:{at:string})=><Button type="link" className="cs-underline" onClick={()=>go({view:'grn-details',grnId:g.id})}>{e.at}</Button>},
    {title:'Event',dataIndex:'event'},{title:'User',dataIndex:'user'},{title:'Inventory / Audit Effect',dataIndex:'effect'}
   ]}/>
  </Card>
  <p className="cs-caption">Individual receipt documents are reviewed in the shared Report Output / Preview. Posted records remain read-only; corrections use authorized reversal, return or adjustment workflows.</p>
 </div>
}
