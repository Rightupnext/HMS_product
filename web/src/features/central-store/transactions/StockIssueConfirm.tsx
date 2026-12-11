import type {Indent} from '../indentData';
import {storeBatches} from '../storeData';
import {itemOf,remainingOf,unitOf,type IssueLine} from './txData';
import {ConfirmDialog} from './txUi';

export default function StockIssueConfirm({open,issueId,indent,lines,onCancel,onConfirm}:{open:boolean;issueId?:string;indent?:Indent;lines:IssueLine[];onCancel:()=>void;onConfirm:()=>void}){
 if(!indent)return null;
 const used=lines.filter(l=>l.qty>0);
 const items=[...new Set(used.map(l=>l.itemId))];
 const qtyFor=(itemId:string)=>used.filter(l=>l.itemId===itemId).reduce((n,l)=>n+l.qty,0);
 const full=indent.items.every(l=>remainingOf(l)-qtyFor(l.itemId)<=0);
 const stockAfter=(l:IssueLine)=>{const item=itemOf(l.itemId),avail=item?.batchTracked?storeBatches.find(b=>b.itemId===l.itemId&&b.id===l.batch)?.available??0:item?.stockWithoutBatch??0;return `${avail} − ${l.qty} = ${avail-l.qty} ${unitOf(l.itemId)}${l.batch?` (${l.batch})`:''}, if stock is unchanged`};
 return <ConfirmDialog open={open} title="Confirm Stock Issue?" confirmText="Confirm Issue" onCancel={onCancel} onConfirm={onConfirm}
  note="Recheck the eligible batch and available quantity. Confirm once to post the issue and update the linked indent."
  rows={[
   ['Issue / Indent',`${issueId??'Assigned on confirmation'} / ${indent.id}`],
   ['Department',indent.department],
   ...used.map(l=>['Item / Batch',`${itemOf(l.itemId)?.name} · ${l.itemId} / ${l.batch||'Not batch-tracked'}`] as [string,string]),
   ...items.map(id=>{const line=indent.items.find(i=>i.itemId===id);return ['Quantity to issue',`${qtyFor(id)} ${unitOf(id)} · remaining approved quantity: ${line?remainingOf(line):0} ${unitOf(id)}`] as [string,string]}),
   ...used.map(l=>['Stock after confirmation',stockAfter(l)] as [string,string]),
   ['Linked indent result',full?'All approved quantities fulfilled → Issued':'Approved quantities remain → Partially Issued']
  ]}/>;
}
