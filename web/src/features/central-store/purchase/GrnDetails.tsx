import {useState} from 'react';
import {Alert,Button,Card,Empty,Input,InputNumber,Select,Space,Table} from 'antd';
import {ArrowLeftOutlined,EyeOutlined} from '@ant-design/icons';
import {fmtDate} from '../storeData';
import {InfoPanel} from './purchaseUi';
import {acceptedFor,fmtStampFull,inspected,isPosted,itemOf,itemTotal,locationCode,outcome,outstandingFor,unitOf,type Grn,type PolicyCheck,type QtyCheck} from './grnData';
import {Disclosure,FinancialDetails,ReceiptSummary,stripKeys,withKeys,type AllocRow} from './grnParts';
import type {PurchaseStore} from './usePurchaseStore';
import type {StoreNav} from '../CentralStoreWorkspace';

const qtyChecks:QtyCheck[]=['Review required','Checked'];
const policyChecks:PolicyCheck[]=['Confirm configured requirements','Confirmed'];

export default function GrnDetails({grn,store,go,jump}:{grn?:Grn;store:PurchaseStore;go:StoreNav;jump:StoreNav}){
 const [rows,setRows]=useState<AllocRow[]>(()=>withKeys(grn?.lines??[])),[remarks,setRemarks]=useState(grn?.verificationRemarks??''),[qtyCheck,setQtyCheck]=useState<QtyCheck>(grn?.qtyCheck??'Review required'),[policyCheck,setPolicyCheck]=useState<PolicyCheck>(grn?.policyCheck??'Confirm configured requirements'),[blockers,setBlockers]=useState<string[]>([]);
 if(!grn)return <Card className="cs-card"><Empty description="Goods receipt not found."/><Button onClick={()=>go({view:'grn'})}>Back to GRN List</Button></Card>;
 const po=store.pos.find(p=>p.id===grn.poId),editable=grn.status==='Submitted'||grn.status==='Under Verification',posted=isPosted(grn);
 const lines=stripKeys(rows),items=[...new Set(lines.map(l=>l.itemId))];
 const setRow=(key:number,p:Partial<AllocRow>)=>setRows(r=>r.map(x=>x.key===key?{...x,...p}:x));
 const verification=()=>({lines,verificationRemarks:remarks.trim(),qtyCheck,policyCheck});
 async function submit(){if(grn!.status==='Pending Approval'){go({view:'grn-post',grnId:grn!.id});return}const b=await store.submitForApproval(grn!.id,verification());setBlockers(b);if(!b.length)jump({view:'grn-post',grnId:grn!.id})}
 const num=(r:AllocRow,key:'accepted'|'rejected'|'quarantined',label:string)=>editable?<InputNumber aria-label={`${label} quantity for ${r.batch||r.itemId}`} min={0} max={r.delivered} precision={0} value={r[key]??null} onChange={v=>setRow(r.key,{[key]:v==null?undefined:Number(v)})} style={{width:'100%'}}/>:(r[key]??'—');
 return <div className="cs-stack">
  <Space wrap><Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'grn'})}>Back to GRN List</Button>{po&&<Button onClick={()=>go({view:'po-details',poId:po.id})}>View Linked PO</Button>}</Space>
  <div><h2 className="cs-status-line">Status: {grn.status}</h2><h3 className="cs-section-title cs-no-top">{grn.id} · {grn.type==='Against PO'?'GRN Against PO':'Direct GRN'}</h3></div>
  {grn.status==='Draft'&&<Alert type="info" showIcon title="Draft receipt" description="Complete the receipt and choose Save & Continue Verification before inspection. Drafts do not update stock."/>}
  {blockers.length>0&&<Alert type="error" showIcon title="Verification incomplete · not submitted for approval" description={<ul>{blockers.map(b=><li key={b}>{b}</li>)}</ul>}/>}
  <InfoPanel title="Receipt Information" rows={[
   ['Receipt Type / PO',grn.type==='Against PO'?`Against PO / ${grn.poId}`:`Direct GRN / ${grn.directReason??'Reason not recorded'}`],
   ['Vendor / Receiving Store',`${grn.vendor} / ${grn.store}`],
   ['GRN Date / Challan',`${fmtDate(grn.at)} / ${grn.challan||'Not recorded'}${grn.challanDate?' · '+fmtDate(grn.challanDate):''}`],
   ['Supplier Invoice / Date',`${grn.invoiceNo||'Not provided'} / ${grn.invoiceDate?fmtDate(grn.invoiceDate):'Not provided'}`],
   ['Created By / Created Date',`${grn.receivedBy} / ${fmtStampFull(grn.createdAt)}`],
   ['Receipt Date/Time / Location',`${fmtStampFull(grn.at)} / ${grn.location}`],
   ['Attachments',[grn.document,grn.authDocs].filter(Boolean).join(', ')||'Not attached · open source documents when provided.'],
   ...(grn.type==='Direct GRN'?[['Authorization reference',grn.authRef||'Not recorded'] as [string,string]]:[])
  ]}/>
  <Card className="cs-card" title="Receipt Quantities">
   <Table className="cs-table" rowKey={id=>id} dataSource={items} pagination={false} scroll={{x:1100}} columns={[
    {title:'Item / Code',render:(_:unknown,id:string)=>`${id} / ${itemOf(id)?.name}`},
    {title:'Unit',render:(_:unknown,id:string)=>unitOf(id)},
    {title:'Ordered',render:(_:unknown,id:string)=>po?.items.find(i=>i.itemId===id)?.ordered??'—'},
    {title:'Prev. Accepted',render:(_:unknown,id:string)=>po?acceptedFor(store.grns,po.id,id,grn.id):'—'},
    {title:'Outstanding Before Receipt',render:(_:unknown,id:string)=>po?outstandingFor(po,store.grns,id,grn.id):'—'},
    {title:'Delivered',render:(_:unknown,id:string)=>itemTotal(lines,id,'delivered')},
    {title:'Invoiced',render:()=>grn.invoiceNo?'Reference recorded':'Not provided'},
    {title:'Accepted',render:(_:unknown,id:string)=>itemTotal(lines,id,'accepted')},
    {title:'Rejected',render:(_:unknown,id:string)=>itemTotal(lines,id,'rejected')},
    {title:'Quarantined',render:(_:unknown,id:string)=>itemTotal(lines,id,'quarantined')}
   ]}/>
  </Card>
  <Card className="cs-card" title="Batch / Item Inspection">
   <Table className="cs-table cs-edit-table" rowKey="key" dataSource={rows} pagination={false} scroll={{x:1180}} columns={[
    {title:'Item / Batch',render:(_:unknown,r:AllocRow)=>`${r.itemId} / ${r.batch||'Untracked'}`},
    {title:'Physical Qty',dataIndex:'delivered'},
    {title:'Accept *',width:100,render:(_:unknown,r:AllocRow)=>num(r,'accepted','Accept')},
    {title:'Reject *',width:100,render:(_:unknown,r:AllocRow)=>num(r,'rejected','Reject')},
    {title:'Hold / Quarantine *',width:110,render:(_:unknown,r:AllocRow)=>num(r,'quarantined','Hold')},
    {title:'Expiry',render:(_:unknown,r:AllocRow)=>r.expiry?fmtDate(r.expiry):'Not applicable'},
    {title:'Inspection Outcome',render:(_:unknown,r:AllocRow)=>{const total=(r.accepted??0)+(r.rejected??0)+(r.quarantined??0);return <span className="cs-cell-stack"><span>{outcome(r)}</span>{inspected(r)&&total!==r.delivered&&<small className="cs-error-text">{total} of {r.delivered} allocated</small>}</span>}},
    {title:'Reason / Inspection Notes *',width:280,render:(_:unknown,r:AllocRow)=>editable?<Input aria-label="Inspection notes" maxLength={200} placeholder={(r.rejected??0)+(r.quarantined??0)>0?'Required for reject or hold':'Inspection notes'} value={r.notes} onChange={e=>setRow(r.key,{notes:e.target.value})}/>:(r.notes||'—')}
   ]}/>
   <p className="cs-caption cs-table-note">Physical delivered = accepted + rejected + quarantined, all in the same base unit. Accept / Hold / Reject may be split by quantity; reasons are required for rejection, hold or discrepancies.</p>
  </Card>
  <Disclosure label="Inspection & Evidence Details"><InfoPanel title="Inspection & Evidence" rows={[['Delivery challan',`${grn.challan||'Not recorded'}${grn.challanDate?' · '+fmtDate(grn.challanDate):''}`],['Supporting document',grn.document??'Not attached'],['Authorization documents',grn.authDocs??(grn.type==='Direct GRN'?'Not attached':'Not applicable')],['Storage locations',[...new Set(lines.map(l=>l.storage))].join(', ')],['Receipt remarks',grn.remarks||'Not recorded'],['Allocation remarks',lines.map(l=>l.remarks).filter(Boolean).join('; ')||'None']]}/></Disclosure>
  <Disclosure label="Financial Receipt Details"><FinancialDetails lines={lines} po={po}/></Disclosure>
  <ReceiptSummary lines={lines} po={po} grns={store.grns} selfId={grn.id} verified={lines.every(inspected)}/>
  <div className="cs-field"><label htmlFor="cs-grn-vremarks">Verification Remarks *</label><Input id="cs-grn-vremarks" maxLength={400} readOnly={!editable} placeholder="Record checks, quantities and handling decisions." value={remarks} onChange={e=>setRemarks(e.target.value)}/></div>
  <InfoPanel title="Inventory Eligibility" rows={[['Usable stock','Only eligible accepted base units become available after authorized posting.'],['Quarantine / rejected goods','Hold separately. Quarantine requires authorized release; rejected goods may require supplier return.'],['Policy gate','Validate expiry, minimum shelf life and required storage conditions before accepted stock becomes available. Missing policy / approval blocks progression.']]}/>
  <div className="cs-notes"><p>Receipt references can be compared here, but full PO-GRN-invoice reconciliation and payment remain in Purchase / Accounts. No invoice approval or payment is triggered.</p><p>Stock eligibility: expired, blocked or policy-failing goods cannot enter usable stock. Valid expiry records support controlled FIFO stock picking; receiving does not issue stock.</p></div>
  <div className="cs-form-grid cs-form-grid-2 cs-no-top">
   <div className="cs-field"><label htmlFor="cs-grn-qcheck">Quantity / Batch / Expiry Check *</label><Select showSearch optionFilterProp="label" id="cs-grn-qcheck" disabled={!editable} value={qtyCheck} onChange={setQtyCheck} options={qtyChecks.map(value=>({value,label:value}))}/></div>
   <div className="cs-field"><label htmlFor="cs-grn-pcheck">Policy / Authorization Check *</label><Select showSearch optionFilterProp="label" id="cs-grn-pcheck" disabled={!editable} value={policyCheck} onChange={setPolicyCheck} options={policyChecks.map(value=>({value,label:value}))}/></div>
  </div>
  <InfoPanel title="Verification Gate" rows={[['Policy requirements','Client confirmation required: minimum shelf life, storage limits, approval sequence and required financial fields.'],['Completion rule','Accepted + rejected + quarantined must equal physical delivered base quantity. Complete required reasons and evidence.'],['Inventory','No usable stock update while verifying. Documented Hold quantities remain unavailable after posting.']]}/>
  <Space wrap>
   <Button disabled={grn.status!=='Draft'&&grn.status!=='Submitted'} onClick={()=>go({view:'grn-edit',grnId:grn.id})}>Back to Edit</Button>
   <Button type="primary" disabled={!editable} onClick={()=>store.saveVerification(grn.id,verification())}>Save Verification</Button>
   <Button disabled={!editable&&grn.status!=='Pending Approval'} onClick={submit}>{grn.status==='Pending Approval'?'Confirm GRN Posting':'Submit for Approval / Confirm'}</Button>
   <Button icon={<EyeOutlined aria-hidden="true"/>} onClick={()=>go({view:'grn-preview',grnId:grn.id})}>{posted?'Print GRN':'Preview GRN'}</Button>
  </Space>
  {posted&&<p className="cs-caption">Posted {grn.postedAt?fmtStampFull(grn.postedAt):''} by {grn.postedBy} · {locationCode(grn.location)}. Posted receipts are read-only.</p>}
 </div>
}
