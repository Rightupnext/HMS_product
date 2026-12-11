import {Button,Card,Empty,Space} from 'antd';
import {DownloadOutlined,PrinterOutlined} from '@ant-design/icons';
import {fmtDate} from '../storeData';
import {fmtStampFull,hospital,isPosted,itemOf,locationCode,sumBy,unitOf,vendorCodes,grnPdf,type Grn} from './grnData';
import type {PurchaseStore} from './usePurchaseStore';
import type {StoreNav} from '../CentralStoreWorkspace';

// Printable goods receipt note: a non-final preview until posted, then the final document.
export function GrnDocument({grn,poDate}:{grn:Grn;poDate?:string}){
 const posted=isPosted(grn);
 const field=(label:string,value:string)=><div><b>{label}</b><span>{value}</span></div>;
 return <article className="cs-grn-doc cs-print-area" aria-label={`Goods receipt note ${grn.id}`}>
  <header><div className="cs-doc-brand"><span className="cs-doc-logo">Logo</span><div><strong>{hospital.name}</strong><small>{hospital.address}</small></div></div><div className="cs-doc-title"><strong>GOODS RECEIPT NOTE</strong><small>{grn.id} · {fmtStampFull(grn.at)}</small><small>Status: {grn.status.toUpperCase()}</small></div></header>
  {!posted&&<div className="cs-doc-banner">{grn.status.toUpperCase()} — NOT POSTED</div>}
  <div className="cs-doc-fields">
   {field('Receipt Type',grn.type==='Against PO'?'GRN Against PO':'Direct GRN')}
   {field('Vendor Name / Code',`${grn.vendor} / ${vendorCodes[grn.vendor]??'—'}`)}
   {field('Purchase Order / Date',grn.poId?`${grn.poId} / ${poDate?fmtDate(poDate):'date not recorded'}`:`None · ${grn.directReason??'Direct GRN'}`)}
   {field('Receiving Store / Location',`${grn.store} / ${locationCode(grn.location)}`)}
   {field('Delivery Challan / Date',`${grn.challan||'Not recorded'} / ${grn.challanDate?fmtDate(grn.challanDate):'Not recorded'}`)}
   {field('Supplier Invoice / Date',`${grn.invoiceNo||'Not provided'} / ${grn.invoiceDate?fmtDate(grn.invoiceDate):'Not provided'}`)}
  </div>
  <table>
   <thead><tr><th>Item Code</th><th>Item Name</th><th>Unit</th><th>Delivered Qty</th><th>Accepted Qty</th><th>Rejected Qty</th><th>Quarantined Qty</th><th>Batch / Lot</th><th>Mfg. Date</th><th>Expiry Date</th><th>Inspection Remarks</th></tr></thead>
   <tbody>{grn.lines.map((l,i)=><tr key={i}><td>{l.itemId}</td><td>{itemOf(l.itemId)?.name}</td><td>{unitOf(l.itemId)}</td><td>{l.delivered}</td><td>{l.accepted??'—'}</td><td>{l.rejected??'—'}</td><td>{l.quarantined??'—'}</td><td>{l.batch||'Untracked'}</td><td>{l.mfg?fmtDate(l.mfg):'Not recorded'}</td><td>{l.expiry?fmtDate(l.expiry):'Not applicable'}</td><td>{l.notes||l.remarks||'—'}</td></tr>)}</tbody>
  </table>
  <div className="cs-doc-fields cs-doc-totals">{field('Total Delivered',sumBy(grn.lines,'delivered'))}{field('Total Accepted',sumBy(grn.lines,'accepted'))}{field('Total Rejected',sumBy(grn.lines,'rejected'))}{field('Total Quarantined',sumBy(grn.lines,'quarantined'))}</div>
  <p className="cs-doc-strong">{posted?'Only eligible accepted quantities entered usable stock. Rejected and quarantined quantities remain outside usable stock.':'NON-FINAL RECEIPT — No stock update. Inspection quantities are subject to verification and approval.'}</p>
  <div className="cs-doc-fields cs-doc-totals">{field('Received By',grn.receivedBy)}{field('Verified By',grn.verifiedBy??'In progress / not completed')}{field('Approved / Posted By',grn.postedBy??'Not posted')}{field('Posting Date and Time',grn.postedAt?fmtStampFull(grn.postedAt):'Not posted')}</div>
  <p className="cs-doc-small">This GRN records goods receipt and inspection. It is not a supplier invoice or proof of supplier payment.</p>
  <footer><span>Page 1 of 1</span><span>{posted?'Print timestamp: generated at print/download time':'Preview timestamp: generated when previewed'}</span></footer>
 </article>;
}

export function grnDocumentActions(grn:Grn|undefined,go:StoreNav){
 if(!grn)return null;
 const posted=isPosted(grn);
 const download=()=>{const url=URL.createObjectURL(grnPdf(grn,posted?'Final posted document':'Preview only - non-final document'));const a=document.createElement('a');a.href=url;a.download=`${grn.id}${posted?'':'-draft'}.pdf`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
 return <Space wrap>{posted&&<Button icon={<PrinterOutlined aria-hidden="true"/>} onClick={()=>window.print()}>Print GRN</Button>}<Button icon={<DownloadOutlined aria-hidden="true"/>} onClick={download}>{posted?'Download PDF':'Download Draft PDF'}</Button><Button onClick={()=>go({view:'grn-details',grnId:grn.id})}>Close Preview</Button></Space>;
}

export default function GrnPreview({grn,store,go}:{grn?:Grn;store:PurchaseStore;go:StoreNav}){
 if(!grn)return <Card className="cs-card"><Empty description="Goods receipt not found."/><Button onClick={()=>go({view:'grn'})}>Back to GRN List</Button></Card>;
 return <div className="cs-stack">
  <GrnDocument grn={grn} poDate={store.pos.find(p=>p.id===grn.poId)?.date}/>
  <p className="cs-caption">{isPosted(grn)?'Final document. Print GRN uses the browser print dialog; Download PDF saves a text copy of this receipt.':'Preview only. Final Print GRN and Download PDF become available after successful posting.'}</p>
 </div>
}
