import {useEffect,useRef,useState} from 'react';
import {Alert,Button,Card,DatePicker,Input,InputNumber,Select,Space,Table} from 'antd';
import {ArrowLeftOutlined,PlusOutlined} from '@ant-design/icons';
import dayjs from 'dayjs';
import {storeToday} from '../storeData';
import {receivingStores} from './purchaseData';
import {acceptedFor,itemOf,itemTotal,outstandingFor,purchaseUnit,receiptErrors,receivablePo,receivingLocations,unitOf,vendorCodes,type Grn} from './grnData';
import {ChallanFields,Disclosure,FileField,FinancialDetails,ReceiptSummary,dateInput,newRow,stripKeys,withKeys,type AllocRow} from './grnParts';
import type {GrnInput,PurchaseStore} from './usePurchaseStore';
import type {StoreNav} from '../CentralStoreWorkspace';

type Draft=Omit<GrnInput,'lines'|'type'>&{rows:AllocRow[]};

export default function GrnPoForm({grn,poId,store,userName,go,onSave,onDirty}:{grn?:Grn;poId?:string;store:PurchaseStore;userName:string;go:StoreNav;onSave:(data:GrnInput,submit:boolean)=>void;onDirty:(dirty:boolean)=>void}){
 const eligible=store.pos.filter(p=>receivablePo(p,store.grns)||p.id===grn?.poId);
 const rowsFor=(id?:string)=>{const po=store.pos.find(p=>p.id===id);return po?po.items.filter(i=>outstandingFor(po,store.grns,i.itemId,grn?.id)>0).map(i=>newRow({itemId:i.itemId})):[]};
 const [draft,setDraft]=useState<Draft>(()=>{if(grn){const {lines,type,id,status,activity,verificationRemarks,qtyCheck,policyCheck,verifiedBy,verifiedAt,postedBy,postedAt,appliedToStock,createdAt,...rest}=grn;return {...rest,rows:withKeys(lines)}}const po=eligible.find(p=>p.id===poId);return {at:`${storeToday}T${dayjs().format('HH:mm')}`,poId:po?.id,vendor:po?.vendor??'',store:receivingStores[0],location:receivingLocations[0],challan:'',challanDate:storeToday,invoiceNo:'',invoiceDate:'',receivedBy:userName,remarks:'',rows:rowsFor(po?.id)}});
 const [errors,setErrors]=useState<string[]>([]);
 const baseline=useRef(JSON.stringify(draft)),dirty=JSON.stringify(draft)!==baseline.current;
 useEffect(()=>{onDirty(dirty)},[dirty]);
 useEffect(()=>()=>onDirty(false),[]);
 const set=(p:Partial<Draft>)=>setDraft(d=>({...d,...p}));
 const setRow=(key:number,p:Partial<AllocRow>)=>setDraft(d=>({...d,rows:d.rows.map(r=>r.key===key?{...r,...p}:r)}));
 const po=store.pos.find(p=>p.id===draft.poId);
 const poItems=po?.items.filter(i=>outstandingFor(po,store.grns,i.itemId,grn?.id)>0)??[];
 const lines=stripKeys(draft.rows);
 function save(submit:boolean){
  const data:GrnInput={...draft,type:'Against PO',remarks:draft.remarks.trim(),lines:submit?lines.filter(l=>l.delivered>0).map(l=>({...l,batch:l.batch.trim()})):lines};
  const e=submit?receiptErrors(data,po,store.grns,grn?.id):!po?['Select an eligible approved purchase order.']:[];
  setErrors(e);if(e.length)return;
  baseline.current=JSON.stringify(draft);onDirty(false);onSave(data,submit);
 }
 return <div className="cs-stack">
  <Space wrap><Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'grn'})}>Back to GRN List</Button></Space>
  <Card className="cs-card">
   {errors.length>0&&<Alert className="cs-form-alert" type="error" showIcon title="Check the receipt details" description={<ul>{errors.map(e=><li key={e}>{e}</li>)}</ul>}/>}
   <div className="cs-form-grid cs-form-grid-3">
    <div className="cs-field"><label htmlFor="cs-grn-no">GRN Number · generated</label><Input id="cs-grn-no" readOnly value={grn?.id??'Assigned when draft is saved'}/></div>
    <div className="cs-field"><label htmlFor="cs-grn-at">GRN Date and Time *</label><DatePicker inputReadOnly placement="bottomLeft" id="cs-grn-at" showTime={{format:'HH:mm'}} format="DD MMM YYYY · HH:mm" value={draft.at?dayjs(draft.at):null} disabledDate={d=>d.format('YYYY-MM-DD')>storeToday} onChange={d=>set({at:d?.format('YYYY-MM-DDTHH:mm')??''})}/></div>
    <div className="cs-field"><label htmlFor="cs-grn-po">Purchase Order *</label><Select optionFilterProp="label" id="cs-grn-po" showSearch={{optionFilterProp:'label'}} placeholder="Search eligible POs" disabled={!!grn} value={draft.poId} onChange={id=>set({poId:id,vendor:store.pos.find(p=>p.id===id)?.vendor??'',rows:rowsFor(id)})} options={eligible.map(p=>({value:p.id,label:`${p.id} · ${p.vendor}`}))}/></div>
   </div>
   <h3 className="cs-section-title">Receipt Information</h3>
   <div className="cs-form-grid cs-form-grid-3">
    <div className="cs-field"><label htmlFor="cs-grn-vendor">Vendor Name · auto-filled / read-only</label><Input id="cs-grn-vendor" readOnly value={draft.vendor||'From selected PO'}/></div>
    <div className="cs-field"><label htmlFor="cs-grn-vcode">Vendor Code · auto-filled</label><Input id="cs-grn-vcode" readOnly value={vendorCodes[draft.vendor]??'—'}/></div>
    <div className="cs-field"><label htmlFor="cs-grn-store">Receiving Store *</label><Select showSearch optionFilterProp="label" id="cs-grn-store" value={draft.store} onChange={v=>set({store:v})} options={receivingStores.map(value=>({value,label:value}))}/></div>
   </div>
   <div className="cs-field cs-form-row"><label htmlFor="cs-grn-loc">Receiving Location *</label><Select showSearch optionFilterProp="label" id="cs-grn-loc" value={draft.location} onChange={v=>set({location:v})} options={receivingLocations.map(value=>({value,label:value}))}/></div>
   <p className="cs-caption cs-form-hint">Only eligible approved POs with outstanding quantities are selectable. Vendor and ordered items populate from the selected PO.</p>
   <div className="cs-form-row"><ChallanFields value={draft} set={set}/></div>
   <div className="cs-form-grid cs-form-grid-3 cs-form-row">
    <div className="cs-field"><label htmlFor="cs-grn-recv">Received By · read-only</label><Input id="cs-grn-recv" readOnly value={draft.receivedBy}/></div>
    <div className="cs-field"><label htmlFor="cs-grn-doc">Supporting Document</label><FileField id="cs-grn-doc" value={draft.document} placeholder="Optional unless required" onChange={document=>set({document})}/></div>
    <div className="cs-field"><label htmlFor="cs-grn-remarks">Remarks</label><Input id="cs-grn-remarks" maxLength={300} value={draft.remarks} onChange={e=>set({remarks:e.target.value})}/></div>
   </div>
  </Card>
  <Card className="cs-card" title="PO Item Receipt Details">
   <Table className="cs-table" rowKey="itemId" dataSource={po?.items??[]} pagination={false} scroll={{x:900}} locale={{emptyText:'Select a purchase order to fetch its items.'}} columns={[
    {title:'Item Code',dataIndex:'itemId'},
    {title:'Item Name',render:(_:unknown,i:{itemId:string})=>itemOf(i.itemId)?.name},
    {title:'Unit',render:(_:unknown,i:{itemId:string})=>unitOf(i.itemId)},
    {title:'Ordered',dataIndex:'ordered'},
    {title:'Previously Accepted',render:(_:unknown,i:{itemId:string})=>acceptedFor(store.grns,po!.id,i.itemId,grn?.id)},
    {title:'Outstanding',render:(_:unknown,i:{itemId:string})=>outstandingFor(po!,store.grns,i.itemId,grn?.id)},
    {title:'Current Delivered',render:(_:unknown,i:{itemId:string})=>`${itemTotal(lines,i.itemId,'delivered')} · batch total`},
    {title:'Free Quantity',render:(_:unknown,i:{itemId:string})=>itemTotal(lines,i.itemId,'free')}
   ]}/>
   <p className="cs-caption cs-table-note">PO items are fetched and cannot be replaced with unrelated items. Extra goods require an authorized exception or a separate approved receipt.</p>
  </Card>
  <Card className="cs-card" title="Batch / Lot and Expiry Details" extra={<Button icon={<PlusOutlined aria-hidden="true"/>} disabled={!poItems.length} onClick={()=>set({rows:[...draft.rows,newRow({itemId:poItems.find(i=>itemOf(i.itemId)?.batchTracked)?.itemId??poItems[0].itemId})]})}>Add Batch Allocation</Button>}>
   <Table className="cs-table cs-edit-table" rowKey="key" dataSource={draft.rows} pagination={false} scroll={{x:1280}} locale={{emptyText:'No allocations. Add a batch allocation for each delivered lot.'}} columns={[
    {title:'Item / Code',width:210,render:(_:unknown,r:AllocRow)=><Select showSearch optionFilterProp="label" aria-label="Allocation item" value={r.itemId} onChange={itemId=>setRow(r.key,{itemId,batch:'',expiry:'',mfg:''})} options={poItems.map(i=>({value:i.itemId,label:`${i.itemId} / ${itemOf(i.itemId)?.name}`,disabled:!itemOf(i.itemId)?.batchTracked&&i.itemId!==r.itemId&&draft.rows.some(x=>x.itemId===i.itemId)}))} style={{width:'100%'}}/>},
    {title:'Batch / Lot *',width:130,render:(_:unknown,r:AllocRow)=>itemOf(r.itemId)?.batchTracked?<Input aria-label="Batch or lot" maxLength={30} value={r.batch} onChange={e=>setRow(r.key,{batch:e.target.value})}/>:'Untracked'},
    {title:'Delivered *',width:100,render:(_:unknown,r:AllocRow)=><InputNumber aria-label="Delivered quantity" min={0} precision={0} value={r.delivered} onChange={v=>setRow(r.key,{delivered:Number(v)||0})} style={{width:'100%'}}/>},
    {title:'Free Quantity',width:100,render:(_:unknown,r:AllocRow)=><InputNumber aria-label="Free quantity" min={0} max={r.delivered} precision={0} value={r.free} onChange={v=>setRow(r.key,{free:Number(v)||0})} style={{width:'100%'}}/>},
    {title:'Purchase Unit',render:(_:unknown,r:AllocRow)=>purchaseUnit(r.itemId)},
    {title:'Manufacturing',width:150,render:(_:unknown,r:AllocRow)=>itemOf(r.itemId)?.batchTracked?dateInput(r.mfg,v=>setRow(r.key,{mfg:v}),'Manufacturing date',{placeholder:'Not recorded',max:storeToday}):'Not applicable'},
    {title:'Expiry *',width:150,render:(_:unknown,r:AllocRow)=>itemOf(r.itemId)?.batchTracked?dateInput(r.expiry,v=>setRow(r.key,{expiry:v}),'Expiry date'):'Not applicable'},
    {title:'Storage Location / Remarks',width:240,render:(_:unknown,r:AllocRow)=><div className="cs-inline-pair"><Select showSearch optionFilterProp="label" aria-label="Storage location" value={r.storage} onChange={storage=>setRow(r.key,{storage})} options={receivingLocations.map(l=>({value:l.split(' · ')[0],label:l.split(' · ')[0]}))}/><Input aria-label="Allocation remarks" maxLength={120} placeholder="Remarks" value={r.remarks} onChange={e=>setRow(r.key,{remarks:e.target.value})}/></div>},
    {title:'Action',render:(_:unknown,r:AllocRow)=><Button type="link" danger size="small" onClick={()=>set({rows:draft.rows.filter(x=>x.key!==r.key)})}>Remove</Button>}
   ]}/>
   <div className="cs-notes"><p>Enter quantities per batch / lot; item totals are calculated from allocations. Untracked PO items use editable item quantities. Manufacturing date is optional.</p><p>Record physical delivery here. Verification allocates accepted, rejected and quarantined quantities; drafts do not update stock.</p><p>Count free units once. Quantities must use the configured purchase-to-base conversion; missing conversion or valuation policy requires review.</p></div>
  </Card>
  <Disclosure label="Unit, Pack & Financial Details"><FinancialDetails lines={lines} po={po}/></Disclosure>
  <ReceiptSummary lines={lines} po={po} grns={store.grns} selfId={grn?.id}/>
  <Space wrap><Button type="primary" onClick={()=>save(false)}>Save Draft</Button><Button onClick={()=>save(true)}>Save &amp; Continue Verification</Button><Button onClick={()=>go(grn?{view:'grn-details',grnId:grn.id}:{view:'grn'})}>Cancel</Button></Space>
  <p className="cs-caption">Draft / Submitted / Under Verification: no stock update. Saving or uploading invoice references does not create an invoice or trigger payment. All examples are fictional.</p>
 </div>
}
