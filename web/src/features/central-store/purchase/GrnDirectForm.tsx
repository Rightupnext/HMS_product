import {useEffect,useRef,useState} from 'react';
import {Alert,Button,Card,DatePicker,Input,InputNumber,Select,Space,Table} from 'antd';
import {ArrowLeftOutlined,PlusOutlined} from '@ant-design/icons';
import dayjs from 'dayjs';
import {isActiveItem,storeItems,storeToday} from '../storeData';
import {receivingStores,vendors} from './purchaseData';
import {InfoPanel} from './purchaseUi';
import {directReasons,itemOf,purchaseUnit,receiptErrors,receivingLocations,vendorCodes,type Grn} from './grnData';
import {ChallanFields,Disclosure,FileField,FinancialDetails,ReceiptSummary,dateInput,newRow,stripKeys,withKeys,type AllocRow} from './grnParts';
import type {GrnInput,PurchaseStore} from './usePurchaseStore';
import type {StoreNav} from '../CentralStoreWorkspace';

type Draft=Omit<GrnInput,'lines'|'type'>&{rows:AllocRow[]};

export default function GrnDirectForm({grn,store,userName,go,onSave,onDirty}:{grn?:Grn;store:PurchaseStore;userName:string;go:StoreNav;onSave:(data:GrnInput,submit:boolean)=>void;onDirty:(dirty:boolean)=>void}){
 const [draft,setDraft]=useState<Draft>(()=>{if(grn){const {lines,type,id,status,activity,verificationRemarks,qtyCheck,policyCheck,verifiedBy,verifiedAt,postedBy,postedAt,appliedToStock,createdAt,...rest}=grn;return {...rest,rows:withKeys(lines)}}return {at:`${storeToday}T${dayjs().format('HH:mm')}`,vendor:'',store:receivingStores[0],location:receivingLocations[0],challan:'',challanDate:storeToday,invoiceNo:'',invoiceDate:'',receivedBy:userName,remarks:'',authRef:'',rows:[]}});
 const [pick,setPick]=useState<string>(),[errors,setErrors]=useState<string[]>([]);
 const baseline=useRef(JSON.stringify(draft)),dirty=JSON.stringify(draft)!==baseline.current;
 useEffect(()=>{onDirty(dirty)},[dirty]);
 useEffect(()=>()=>onDirty(false),[]);
 const set=(p:Partial<Draft>)=>setDraft(d=>({...d,...p}));
 const setRow=(key:number,p:Partial<AllocRow>)=>setDraft(d=>({...d,rows:d.rows.map(r=>r.key===key?{...r,...p}:r)}));
 const lines=stripKeys(draft.rows);
 // Untracked items take one row; tracked items may repeat as separate batch allocations.
 function addItem(){if(!pick)return;const item=itemOf(pick);if(!item?.batchTracked&&draft.rows.some(r=>r.itemId===pick)){setErrors([`${item?.name} is untracked and already added.`]);return}set({rows:[...draft.rows,newRow({itemId:pick})]});setPick(undefined);setErrors([])}
 function save(submit:boolean){
  const data:GrnInput={...draft,type:'Direct GRN',poId:undefined,remarks:draft.remarks.trim(),lines:submit?lines.filter(l=>l.delivered>0).map(l=>({...l,batch:l.batch.trim()})):lines};
  const e=submit?receiptErrors(data,undefined,store.grns,grn?.id):!draft.vendor?['Select the vendor.']:[];
  setErrors(e);if(e.length)return;
  baseline.current=JSON.stringify(draft);onDirty(false);onSave(data,submit);
 }
 const untracked=lines.filter(l=>!itemOf(l.itemId)?.batchTracked).map(l=>itemOf(l.itemId)?.name);
 return <div className="cs-stack">
  <Space wrap><Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'grn'})}>Back to GRN List</Button></Space>
  <Card className="cs-card">
   {errors.length>0&&<Alert className="cs-form-alert" type="error" showIcon title="Check the receipt details" description={<ul>{errors.map(e=><li key={e}>{e}</li>)}</ul>}/>}
   <div className="cs-form-grid cs-form-grid-3">
    <div className="cs-field"><label htmlFor="cs-dgrn-no">GRN Number · generated</label><Input id="cs-dgrn-no" readOnly value={grn?.id??'Assigned when draft is saved'}/></div>
    <div className="cs-field"><label htmlFor="cs-dgrn-at">GRN Date and Time *</label><DatePicker inputReadOnly placement="bottomLeft" id="cs-dgrn-at" showTime={{format:'HH:mm'}} format="DD MMM YYYY · HH:mm" value={draft.at?dayjs(draft.at):null} disabledDate={d=>d.format('YYYY-MM-DD')>storeToday} onChange={d=>set({at:d?.format('YYYY-MM-DDTHH:mm')??''})}/></div>
    <div className="cs-field"><label htmlFor="cs-dgrn-type">Receipt Type · read-only</label><Input id="cs-dgrn-type" readOnly value="Direct GRN"/></div>
   </div>
   <h3 className="cs-section-title">Receipt Information</h3>
   <InfoPanel title="Direct GRN — No Purchase Order Linked" rows={[['Use restriction','For approved emergencies or authorized non-PO purchases only. Standard procurement uses an approved PO.']]}/>
   <div className="cs-form-grid cs-form-row">
    <div className="cs-field"><label htmlFor="cs-dgrn-vendor">Vendor Name * · search</label><Select optionFilterProp="label" id="cs-dgrn-vendor" showSearch={{optionFilterProp:'label'}} placeholder="Search vendor" value={draft.vendor||undefined} onChange={vendor=>set({vendor})} options={vendors.map(value=>({value,label:value}))}/></div>
    <div className="cs-field"><label htmlFor="cs-dgrn-vcode">Vendor Code · auto-filled</label><Input id="cs-dgrn-vcode" readOnly value={vendorCodes[draft.vendor]??'—'}/></div>
    <div className="cs-field"><label htmlFor="cs-dgrn-store">Receiving Store *</label><Select showSearch optionFilterProp="label" id="cs-dgrn-store" value={draft.store} onChange={v=>set({store:v})} options={receivingStores.map(value=>({value,label:value}))}/></div>
    <div className="cs-field"><label htmlFor="cs-dgrn-recv">Received By · read-only</label><Input id="cs-dgrn-recv" readOnly value={draft.receivedBy}/></div>
   </div>
   <div className="cs-field cs-form-row"><label htmlFor="cs-dgrn-loc">Receiving Location *</label><Select showSearch optionFilterProp="label" id="cs-dgrn-loc" value={draft.location} onChange={v=>set({location:v})} options={receivingLocations.map(value=>({value,label:value}))}/></div>
   <div className="cs-form-row"><ChallanFields value={draft} set={set}/></div>
   <h3 className="cs-section-title">Direct Receipt Authorization</h3>
   <div className="cs-form-grid cs-form-grid-3">
    <div className="cs-field"><label htmlFor="cs-dgrn-reason">Reason for Direct GRN *</label><Select showSearch optionFilterProp="label" id="cs-dgrn-reason" placeholder="Select reason" value={draft.directReason} onChange={directReason=>set({directReason})} options={directReasons.map(value=>({value,label:value}))}/></div>
    <div className="cs-field"><label htmlFor="cs-dgrn-auth">Authorization Reference / Approval Number</label><Input id="cs-dgrn-auth" maxLength={60} placeholder="Recorded approval reference" value={draft.authRef} onChange={e=>set({authRef:e.target.value})}/></div>
    <div className="cs-field"><label htmlFor="cs-dgrn-docs">Supporting Documents</label><FileField id="cs-dgrn-docs" value={draft.authDocs} placeholder="Approval document if required" onChange={authDocs=>set({authDocs})}/></div>
   </div>
   <p className="cs-caption cs-form-hint">Reasons: {directReasons.join(', ')}. Verify the recorded approval; document requirements follow hospital policy.</p>
  </Card>
  <Card className="cs-card" title="Manually Add Goods">
   <div className="cs-add-row"><div className="cs-field"><label htmlFor="cs-dgrn-add">Add Item</label><Select optionFilterProp="label" id="cs-dgrn-add" showSearch={{optionFilterProp:'label'}} placeholder="Search Item Master by name or code" value={pick} onChange={setPick} options={storeItems.filter(isActiveItem).map(i=>({value:i.id,label:`${i.name} · ${i.id}`}))}/></div><Button icon={<PlusOutlined aria-hidden="true"/>} disabled={!pick} onClick={addItem}>Add Item</Button></div>
   <p className="cs-caption cs-form-hint">Choose active Item Master records; code, name and unit populate automatically. Prevent duplicate item rows unless separate batch allocations are required.</p>
   <Table className="cs-table cs-edit-table cs-form-row" rowKey="key" dataSource={draft.rows} pagination={false} scroll={{x:1360}} locale={{emptyText:'No goods added yet.'}} columns={[
    {title:'Item Code',dataIndex:'itemId'},
    {title:'Item Name',render:(_:unknown,r:AllocRow)=>itemOf(r.itemId)?.name},
    {title:'Purchase / Base Unit',render:(_:unknown,r:AllocRow)=>`${purchaseUnit(r.itemId)} / ${purchaseUnit(r.itemId)}`},
    {title:'Batch / Lot',width:130,render:(_:unknown,r:AllocRow)=>itemOf(r.itemId)?.batchTracked?<Input aria-label="Batch or lot" maxLength={30} value={r.batch} onChange={e=>setRow(r.key,{batch:e.target.value})}/>:'Untracked'},
    {title:'Expiry',width:150,render:(_:unknown,r:AllocRow)=>itemOf(r.itemId)?.batchTracked?dateInput(r.expiry,v=>setRow(r.key,{expiry:v}),'Expiry date'):'Not applicable'},
    {title:'Delivered Incl. Free *',width:120,render:(_:unknown,r:AllocRow)=><InputNumber aria-label="Delivered including free" min={0} precision={0} value={r.delivered} onChange={v=>setRow(r.key,{delivered:Number(v)||0})} style={{width:'100%'}}/>},
    {title:'Free Quantity',width:100,render:(_:unknown,r:AllocRow)=><InputNumber aria-label="Free quantity" min={0} max={r.delivered} precision={0} value={r.free} onChange={v=>setRow(r.key,{free:Number(v)||0})} style={{width:'100%'}}/>},
    {title:'Purchase Rate',width:130,render:(_:unknown,r:AllocRow)=><InputNumber aria-label="Purchase rate" min={0} precision={2} prefix="₹" placeholder="Enter rate" value={r.rate??null} onChange={v=>setRow(r.key,{rate:v==null?undefined:Number(v)})} style={{width:'100%'}}/>},
    {title:'Storage Location',width:120,render:(_:unknown,r:AllocRow)=><Select showSearch optionFilterProp="label" aria-label="Storage location" value={r.storage} onChange={storage=>setRow(r.key,{storage})} options={receivingLocations.map(l=>({value:l.split(' · ')[0],label:l.split(' · ')[0]}))} style={{width:'100%'}}/>},
    {title:'Item Remarks / Action',width:220,render:(_:unknown,r:AllocRow)=><div className="cs-cell-stack"><Input aria-label="Item remarks" maxLength={120} value={r.remarks} onChange={e=>setRow(r.key,{remarks:e.target.value})}/><Button type="link" danger size="small" className="cs-inline-link" onClick={()=>set({rows:draft.rows.filter(x=>x.key!==r.key)})}>Remove</Button></div>}
   ]}/>
   <div className="cs-notes">
    {untracked.length>0&&<p>{[...new Set(untracked)].join(', ')} {untracked.length===1?'is':'are'} untracked: batch and expiry inputs are hidden. Tracked items show batch allocations and only their required tracking fields.</p>}
    <p>Record physical delivery here. Verification allocates accepted, rejected and quarantined quantities; drafts do not update stock.</p>
    <p>Direct GRN has no linked Purchase Order. Ensure the required approval and supporting documentation are available before posting.</p>
    <p>Count free units once. Quantities must use the configured purchase-to-base conversion; missing conversion or valuation policy requires review.</p>
   </div>
  </Card>
  <Disclosure label="Unit, Pack & Financial Details"><FinancialDetails lines={lines}/></Disclosure>
  <ReceiptSummary lines={lines} grns={store.grns} selfId={grn?.id}/>
  <Space wrap><Button type="primary" onClick={()=>save(false)}>Save Draft</Button><Button onClick={()=>save(true)}>Save &amp; Continue Verification</Button><Button onClick={()=>go(grn?{view:'grn-details',grnId:grn.id}:{view:'grn'})}>Cancel</Button></Space>
  <p className="cs-caption">Draft / Submitted / Under Verification: no stock update. Saving or uploading invoice references does not create an invoice or trigger payment. All examples are fictional.</p>
 </div>
}
