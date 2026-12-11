import {App,Button,Card,Empty,Space} from 'antd';
import {fmtDate} from '../storeData';
import {qtyText} from './purchaseData';
import {InfoPanel} from './purchaseUi';
import {acceptedFor,isPosted,locationCode,outstandingFor,paidAccepted,postingBlockers,sumBy,type Grn} from './grnData';
import type {PurchaseStore} from './usePurchaseStore';
import type {StoreNav} from '../CentralStoreWorkspace';

export default function GrnPostConfirm({grn,store,go}:{grn?:Grn;store:PurchaseStore;go:StoreNav}){
 const {message}=App.useApp();
 if(!grn)return <Card className="cs-card cs-confirm-card"><Empty description="Goods receipt not found."/><Button onClick={()=>go({view:'grn'})}>Back to GRN List</Button></Card>;
 if(isPosted(grn))return <Card className="cs-card cs-confirm-card"><h2 className="cs-confirm-title">Already Posted</h2><p className="cs-confirm-text">{grn.id} was posted by {grn.postedBy}. Posting cannot be repeated.</p><Space wrap><Button onClick={()=>go({view:'grn-details',grnId:grn.id})}>Back to Verification</Button><Button type="primary" onClick={()=>go({view:'grn-preview',grnId:grn.id})}>Print GRN</Button></Space></Card>;
 const po=store.pos.find(p=>p.id===grn.poId);
 const blockers=[...(grn.status!=='Pending Approval'?['Submit the verified receipt for approval before posting.']:[]),...postingBlockers(grn,po,store.grns)];
 const ready=!blockers.length;
 const items=po?.items??[];
 const after=items.map(i=>({itemId:i.itemId,qty:Math.max(0,outstandingFor(po!,store.grns,i.itemId,grn.id)-grn.lines.filter(l=>l.itemId===i.itemId).reduce((n,l)=>n+paidAccepted(l),0))}));
 const cumulative=items.map(i=>({itemId:i.itemId,qty:acceptedFor(store.grns,po!.id,i.itemId,grn.id)+grn.lines.filter(l=>l.itemId===i.itemId).reduce((n,l)=>n+paidAccepted(l),0)}));
 const earlier=store.grns.filter(g=>g.poId===grn.poId&&g.id!==grn.id&&isPosted(g)).map(g=>g.id);
 const reasons=(key:'rejected'|'quarantined')=>[...new Set(grn.lines.filter(l=>(l[key]??0)>0).map(l=>l.notes).filter(Boolean))].join('; ');
 async function confirm(){const error=await store.postGrn(grn!.id);if(error===false)return;if(error){message.error(error);return}go({view:'grn-preview',grnId:grn!.id})}
 return <Card className="cs-card cs-confirm-card cs-confirm-wide">
  <h2 className="cs-confirm-title">{ready?'Ready to Post':'Posting Blocked'}</h2>
  <p className="cs-status-sub">{grn.status} · {ready?'all required checks complete':'required checks incomplete'}</p>
  <InfoPanel title="Final Read-only Receipt Summary" rows={[
   ['GRN / Receipt Type',`${grn.id} / ${grn.type}`],
   ['Purchase Order',grn.poId??'None · Direct GRN'],
   ['Vendor / Store / Location',`${grn.vendor} / ${grn.store} / ${locationCode(grn.location)}`],
   ['Delivered / Free',`${sumBy(grn.lines,'delivered')} / ${grn.lines.some(l=>l.free)?sumBy(grn.lines,'free'):'0'} free`],
   ['Accepted · eligible for usable stock',sumBy(grn.lines,'accepted')],
   ['Rejected · outside usable stock',`${sumBy(grn.lines,'rejected')}${reasons('rejected')?' · '+reasons('rejected'):''}`],
   ['Quarantined · unavailable',`${sumBy(grn.lines,'quarantined')}${reasons('quarantined')?' · '+reasons('quarantined'):''}`],
   ['Batch / Expiry',grn.lines.map(l=>`${l.batch||l.itemId}: accept ${l.accepted??'—'}, reject ${l.rejected??'—'}, hold ${l.quarantined??'—'}${l.expiry?'; expiry '+fmtDate(l.expiry):''}`).join('. ')+'.'],
   ...(po?[['PO status after posting',`${after.every(a=>a.qty===0)?'Fully Received':'Partially Received'} · ${after.every(a=>a.qty===0)?'no quantity outstanding':qtyText(after)+' remain outstanding'}`],['Cumulative posted acceptance',`${qtyText(cumulative)}${earlier.length?' including earlier '+earlier.join(', '):''}`]] as [string,string][]:[['Authorization',`${grn.directReason??'Not recorded'} · ${grn.authRef||'No reference'}`] as [string,string]]),
   ['Discrepancies / Approval','Reject / hold reasons recorded. Excess, shelf-life, storage and financial exceptions require configured approvals.']
  ]}/>
  <p className="cs-caption cs-table-note">Only eligible accepted base units become available. Rejected and quarantined goods are excluded from usable / dispensing stock.</p>
  {!ready&&<InfoPanel title="Resolve Before Posting" rows={[
   ['Configuration / Authorization','Confirm approval roles, mandatory receipt fields, shelf-life/storage checks, quarantine handling and finance requirements.'],
   ['Quantity / Inspection','Balance accepted + rejected + quarantined against physical delivered base units; record required reasons and evidence.'],
   ...blockers.map((b,i)=>[i?'':'Open items',b] as [string,string]),
   ['Action','Return to verification. Missing checks or required approvals block posting.']
  ]}/>}
  <p className="cs-caption cs-table-note">Posting cannot be repeated. Capture the approver, timestamp and source-linked ledger transaction. Invoice approval and payment remain separate.</p>
  <Space wrap className="cs-form-row"><Button onClick={()=>go({view:'grn-details',grnId:grn.id})}>Back to Verification</Button><Button type="primary" disabled={!ready} onClick={confirm}>Confirm &amp; Post</Button></Space>
 </Card>
}
