import {useEffect,useRef,useState} from 'react';
import {Alert,Button,Card,DatePicker,Input,InputNumber,Select,Space,Table} from 'antd';
import {ArrowLeftOutlined,PlusOutlined} from '@ant-design/icons';
import dayjs from 'dayjs';
import {isActiveItem,fmtDate,storeItems,storeToday} from '../storeData';
import {defaultTaxPct,itemOf,lineTotal,money,poTotals,receivingStores,vendors,type PoLine,type PurchaseOrder,type PurchaseRequest} from './purchaseData';
import {InfoPanel} from './purchaseUi';
import type {PoInput} from './usePurchaseStore';
import type {StoreNav} from '../CentralStoreWorkspace';

type Row=PoLine&{key:number};
type Draft=Omit<PoInput,'items'>&{items:Row[]};
let rowKey=0;
const row=(l:Partial<PoLine>={}):Row=>({key:++rowKey,itemId:'',ordered:0,unitPrice:0,discount:0,taxPct:defaultTaxPct,...l});

export default function PurchaseOrderForm({po,fromPr,go,onSave,onDirty}:{po?:PurchaseOrder;fromPr?:PurchaseRequest;go:StoreNav;onSave:(data:PoInput,submit:boolean)=>void;onDirty:(dirty:boolean)=>void}){
 const [draft,setDraft]=useState<Draft>(()=>po?{vendor:po.vendor,linkedPr:po.linkedPr,expected:po.expected,location:po.location,notes:po.notes,items:po.items.map(l=>row(l))}:{vendor:'',linkedPr:fromPr?.id,expected:fromPr?.requiredBy??'',location:receivingStores[0],notes:fromPr?'Deliver the approved items to Central Store.':'',items:fromPr?fromPr.items.filter(l=>(l.approved??0)>0).map(l=>row({itemId:l.itemId,ordered:l.approved,unitPrice:l.unitCost??0})):[row()]});
 const [errors,setErrors]=useState<string[]>([]);
 const baseline=useRef(JSON.stringify(draft)),dirty=JSON.stringify(draft)!==baseline.current;
 useEffect(()=>{onDirty(dirty)},[dirty]);
 useEffect(()=>()=>onDirty(false),[]);
 const set=(patch:Partial<Draft>)=>setDraft(d=>({...d,...patch}));
 const setRow=(key:number,patch:Partial<PoLine>)=>setDraft(d=>({...d,items:d.items.map(l=>l.key===key?{...l,...patch}:l)}));
 const lines=draft.items.filter(l=>l.itemId),totals=poTotals(lines),used=new Set(draft.items.map(l=>l.itemId));
 function save(submit:boolean){
  const e:string[]=[];
  if(!draft.vendor)e.push('Select the vendor.');
  if(!draft.expected)e.push('Select the expected delivery date.');else if(draft.expected<(po?.date??storeToday))e.push('Expected delivery cannot be before the PO date.');
  if(!draft.location)e.push('Select the delivery location.');
  if(!lines.length)e.push('Add at least one order item.');
  if(lines.some(l=>l.ordered<=0||l.unitPrice<=0))e.push('Enter an ordered quantity and unit price greater than zero for each item.');
  if(lines.some(l=>l.discount<0||l.discount>l.ordered*l.unitPrice))e.push('Discount cannot exceed the line value.');
  if(new Set(lines.map(l=>l.itemId)).size!==lines.length)e.push('Each item can be added only once.');
  setErrors(e);if(e.length)return;
  baseline.current=JSON.stringify(draft);onDirty(false);
  onSave({...draft,notes:draft.notes.trim(),items:lines.map(({key,...l})=>l)},submit);
 }
 const back=()=>go(po?{view:'po-details',poId:po.id}:{view:'purchase-orders'});
 return <div className="cs-stack">
  <Space wrap><Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'purchase-orders'})}>Back to Purchase Orders</Button></Space>
  <Card className="cs-card" title="Order Information">
   {errors.length>0&&<Alert className="cs-form-alert" type="error" showIcon title="Check the order details" description={<ul>{errors.map(e=><li key={e}>{e}</li>)}</ul>}/>}
   <div className="cs-form-grid cs-form-grid-3">
    <div className="cs-field"><label htmlFor="cs-po-number">PO Number</label><Input id="cs-po-number" readOnly value={po?.id??'Automatically assigned on save'}/></div>
    <div className="cs-field"><label htmlFor="cs-po-date">PO Date</label><Input id="cs-po-date" readOnly value={fmtDate(po?.date??storeToday)}/></div>
    <div className="cs-field"><label htmlFor="cs-po-vendor-input">Vendor *</label><Select showSearch optionFilterProp="label" id="cs-po-vendor-input" placeholder="Select vendor" value={draft.vendor||undefined} onChange={vendor=>set({vendor})} options={vendors.map(value=>({value,label:value}))}/></div>
    <div className="cs-field"><label htmlFor="cs-po-linked">Linked Purchase Request(s)</label><Input id="cs-po-linked" readOnly value={draft.linkedPr?`${draft.linkedPr} · Approved`:'Manual PO · No linked request'}/></div>
    <div className="cs-field"><label htmlFor="cs-po-expected">Expected Delivery Date *</label><DatePicker inputReadOnly placement="bottomLeft" id="cs-po-expected" format="DD MMM YYYY" value={draft.expected?dayjs(draft.expected):null} disabledDate={d=>d.format('YYYY-MM-DD')<(po?.date??storeToday)} onChange={d=>set({expected:d?.format('YYYY-MM-DD')??''})}/></div>
    <div className="cs-field"><label htmlFor="cs-po-location">Delivery Location *</label><Select showSearch optionFilterProp="label" id="cs-po-location" value={draft.location} onChange={location=>set({location})} options={receivingStores.map(value=>({value,label:value}))}/></div>
   </div>
   <div className="cs-form-grid cs-form-grid-2">
    <div className="cs-field"><label htmlFor="cs-po-vendor-details">Vendor Details</label><Input id="cs-po-vendor-details" readOnly value={draft.vendor?`${draft.vendor} · From existing Vendor Master record`:'From existing Vendor Master record'}/></div>
    <div className="cs-field"><label htmlFor="cs-po-terms">Payment Terms</label><Input id="cs-po-terms" readOnly value={po?.paymentTerms??'Not configured'}/></div>
   </div>
   <div className="cs-field cs-form-row"><label htmlFor="cs-po-notes">Notes / Terms and Conditions</label><Input id="cs-po-notes" maxLength={300} value={draft.notes} onChange={e=>set({notes:e.target.value})}/></div>
   <p className="cs-caption cs-form-hint">Manual PO creation is available only when permitted. Linked requests and existing item/vendor records are reused.</p>
  </Card>
  <Card className="cs-card" title="Order Items" extra={<Button icon={<PlusOutlined aria-hidden="true"/>} onClick={()=>set({items:[...draft.items,row()]})}>Add Item</Button>}>
   <Table className="cs-table cs-edit-table" rowKey="key" dataSource={draft.items} pagination={false} scroll={{x:1100}} locale={{emptyText:'No items added. Choose Add Item to order stock.'}} columns={[
    {title:'Item Code',render:(_:unknown,l:Row)=>l.itemId||'—'},
    {title:'Item Name',width:230,render:(_:unknown,l:Row)=><Select optionFilterProp="label" aria-label="Order item" showSearch={{optionFilterProp:'label'}} placeholder="Search inventory" value={l.itemId||undefined} onChange={itemId=>setRow(l.key,{itemId})} options={storeItems.filter(isActiveItem).map(i=>({value:i.id,label:i.name,disabled:used.has(i.id)&&i.id!==l.itemId}))} style={{width:'100%'}}/>},
    {title:'Ordered Qty *',width:110,render:(_:unknown,l:Row)=><InputNumber aria-label="Ordered quantity" min={1} precision={0} value={l.ordered||null} onChange={v=>setRow(l.key,{ordered:Number(v)||0})} style={{width:'100%'}}/>},
    {title:'Unit',render:(_:unknown,l:Row)=>itemOf(l.itemId)?.unit??'—'},
    {title:'Unit Price *',width:130,render:(_:unknown,l:Row)=><InputNumber aria-label="Unit price" min={0} precision={2} prefix="₹" value={l.unitPrice||null} onChange={v=>setRow(l.key,{unitPrice:Number(v)||0})} style={{width:'100%'}}/>},
    {title:'Discount',width:120,render:(_:unknown,l:Row)=><InputNumber aria-label="Line discount" min={0} precision={2} prefix="₹" value={l.discount} onChange={v=>setRow(l.key,{discount:Number(v)||0})} style={{width:'100%'}}/>},
    {title:'Tax',render:(_:unknown,l:Row)=>`${l.taxPct}% · Demo`},
    {title:'Line Total',render:(_:unknown,l:Row)=>money(lineTotal(l))},
    {title:'Action',render:(_:unknown,l:Row)=><Button type="link" danger onClick={()=>set({items:draft.items.filter(x=>x.key!==l.key)})}>Remove</Button>}
   ]}/>
  </Card>
  <InfoPanel title="Calculated Order Summary" rows={[['Subtotal',money(totals.subtotal)],['Discount',money(totals.discount)],['Tax',money(totals.tax)],['Grand Total',<strong key="g">{money(totals.grand)}</strong>]]}/>
  <p className="cs-caption">Illustrative prices exclude GST. Tax uses the configured demo rate. Totals recalculate when quantities, prices or discounts change.</p>
  <Space wrap><Button onClick={()=>save(false)}>Save as Draft</Button><Button type="primary" onClick={()=>save(true)}>Submit for Approval</Button><Button onClick={back}>Cancel</Button></Space>
  <p className="cs-caption">Draft → Pending Approval → Approved → Send to Vendor. Ordering does not increase inventory.</p>
 </div>
}
