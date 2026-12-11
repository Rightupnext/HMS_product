import React,{useState} from 'react';
import {Button,DatePicker,Input,Table,Upload} from 'antd';
import {DownOutlined,PaperClipOutlined,RightOutlined} from '@ant-design/icons';
import dayjs from 'dayjs';
import {storeToday} from '../storeData';
import {money,qtyText,type PurchaseOrder} from './purchaseData';
import {InfoPanel} from './purchaseUi';
import {itemOf,outstandingFor,paidAccepted,purchaseUnit,sumBy,unitOf,type Grn,type GrnAllocation} from './grnData';

export type AllocRow=GrnAllocation&{key:number};
let rowKey=0;
export const newRow=(a:Partial<GrnAllocation>&{itemId:string}):AllocRow=>({key:++rowKey,batch:'',delivered:0,free:0,mfg:'',expiry:'',storage:'LOC-001',remarks:'',notes:'',...a});
export const withKeys=(lines:GrnAllocation[])=>lines.map(l=>newRow(l));
export const stripKeys=(rows:AllocRow[])=>rows.map(({key,...l})=>l);
export const dateInput=(value:string,onChange:(v:string)=>void,label:string,opts:{placeholder?:string;max?:string}={})=><DatePicker inputReadOnly placement="bottomLeft" aria-label={label} placeholder={opts.placeholder} format="DD MMM YYYY" value={value?dayjs(value):null} disabledDate={d=>!!opts.max&&d.format('YYYY-MM-DD')>opts.max} onChange={d=>onChange(d?.format('YYYY-MM-DD')??'')} style={{width:'100%'}}/>;

export function FileField({id,value,placeholder,onChange}:{id:string;value?:string;placeholder:string;onChange:(name:string)=>void}){
 return <div className="cs-upload" id={id}><Upload accept=".pdf,.png,.jpg,.jpeg" maxCount={1} showUploadList={false} beforeUpload={f=>{onChange(f.name);return false}}><Button icon={<PaperClipOutlined aria-hidden="true"/>}>Choose file</Button></Upload><span className="cs-caption">{value?`${value} · uploaded`:placeholder}</span></div>;
}

type Docs=Pick<Grn,'challan'|'challanDate'|'invoiceNo'|'invoiceDate'>;
export function ChallanFields({value,set}:{value:Docs;set:(p:Partial<Docs>)=>void}){
 return <div className="cs-form-grid">
  <div className="cs-field"><label htmlFor="cs-grn-challan">Delivery Challan Number</label><Input id="cs-grn-challan" maxLength={40} value={value.challan} onChange={e=>set({challan:e.target.value})}/></div>
  <div className="cs-field"><label htmlFor="cs-grn-challan-date">Delivery Challan Date</label>{dateInput(value.challanDate,v=>set({challanDate:v}),'Delivery challan date',{max:storeToday})}</div>
  <div className="cs-field"><label htmlFor="cs-grn-invoice">Supplier Invoice Number</label><Input id="cs-grn-invoice" maxLength={40} placeholder="Optional · if available" value={value.invoiceNo} onChange={e=>set({invoiceNo:e.target.value})}/></div>
  <div className="cs-field"><label htmlFor="cs-grn-invoice-date">Supplier Invoice Date</label>{dateInput(value.invoiceDate,v=>set({invoiceDate:v}),'Supplier invoice date',{placeholder:'Optional · if available',max:storeToday})}</div>
 </div>;
}

// Collapsible section used for "Unit, Pack & Financial Details" and the inspection evidence panels.
export function Disclosure({label,children}:{label:string;children:React.ReactNode}){
 const [open,setOpen]=useState(false);
 return <div className="cs-disclosure"><Button aria-expanded={open} icon={open?<DownOutlined aria-hidden="true"/>:<RightOutlined aria-hidden="true"/>} iconPlacement="end" onClick={()=>setOpen(o=>!o)}>{label}</Button>{open&&<div className="cs-disclosure-body">{children}</div>}</div>;
}

export function FinancialDetails({lines,po}:{lines:GrnAllocation[];po?:PurchaseOrder}){
 const items=[...new Set(lines.filter(l=>l.itemId).map(l=>l.itemId))];
 const rate=(id:string)=>po?po.items.find(i=>i.itemId===id)?.unitPrice:lines.find(l=>l.itemId===id&&l.rate!=null)?.rate;
 const paid=(id:string)=>lines.filter(l=>l.itemId===id).reduce((n,l)=>n+Math.max(0,l.delivered-l.free),0);
 return <>
  <Table className="cs-table" rowKey={id=>id} dataSource={items} pagination={false} scroll={{x:760}} locale={{emptyText:'No items added.'}} columns={[
   {title:'Item',render:(_:unknown,id:string)=>`${itemOf(id)?.name} · ${id}`},
   {title:'Purchase / Base Unit',render:(_:unknown,id:string)=>`${purchaseUnit(id)} / ${purchaseUnit(id)}`},
   {title:'Conversion',render:(_:unknown,id:string)=>`1 ${purchaseUnit(id).toLowerCase()} = 1 ${purchaseUnit(id).toLowerCase()} · configured`},
   {title:po?'PO Unit Price':'Purchase Rate',render:(_:unknown,id:string)=>rate(id)!=null?money(rate(id)!):'Not available'},
   {title:'Paid Quantity',render:(_:unknown,id:string)=>`${paid(id)} ${unitOf(id)}`},
   {title:'Estimated Value',render:(_:unknown,id:string)=>rate(id)!=null?money(rate(id)!*paid(id)):'Not available'}
  ]}/>
  <p className="cs-caption cs-table-note">Free units are excluded from paid quantity. Saving or uploading invoice references does not create an invoice or trigger payment.</p>
 </>;
}

const freeText=(lines:GrnAllocation[])=>lines.some(l=>l.free>0)?`${sumBy(lines,'free')} free`:'0 free';
export function ReceiptSummary({lines,po,grns,selfId,verified=false}:{lines:GrnAllocation[];po?:PurchaseOrder;grns:Grn[];selfId?:string;verified?:boolean}){
 const used=lines.filter(l=>l.itemId&&l.delivered>0),items=new Set(used.map(l=>l.itemId));
 const pending='Pending verification';
 const outstanding=po?qtyText(po.items.map(i=>({itemId:i.itemId,qty:outstandingFor(po,grns,i.itemId,selfId)}))):'';
 const after=po?qtyText(po.items.map(i=>({itemId:i.itemId,qty:Math.max(0,outstandingFor(po,grns,i.itemId,selfId)-used.filter(l=>l.itemId===i.itemId).reduce((n,l)=>n+paidAccepted(l),0))}))):'';
 return <InfoPanel title="Receipt Summary" rows={[
  ['Total Items',`${items.size} unique ${items.size===1?'item':'items'} · ${used.length} batch ${used.length===1?'allocation':'allocations'}`],
  ['Delivered / Free Quantity',`${sumBy(used,'delivered')} / ${freeText(used)}`],
  ['Accepted Quantity',verified?sumBy(used,'accepted'):pending],
  ['Rejected Quantity',verified?sumBy(used,'rejected'):pending],
  ['Quarantined Quantity',verified?sumBy(used,'quarantined'):pending],
  ...(po?[['PO Outstanding Quantity',verified?`${after} after posting accepted quantities.`:`Current: ${outstanding}; only posted acceptance reduces this balance.`] as [string,string]]:[])
 ]}/>;
}
