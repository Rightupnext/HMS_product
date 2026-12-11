import React from 'react';
import {Button} from 'antd';
import {PlusOutlined} from '@ant-design/icons';
import PurchaseRequestList from './PurchaseRequestList';
import PurchaseRequestForm from './PurchaseRequestForm';
import PurchaseRequestDetails from './PurchaseRequestDetails';
import PurchaseOrderList from './PurchaseOrderList';
import PurchaseOrderForm from './PurchaseOrderForm';
import PurchaseOrderDetails from './PurchaseOrderDetails';
import GrnList from './GrnList';
import GrnPoForm from './GrnPoForm';
import GrnDirectForm from './GrnDirectForm';
import GrnPreview,{grnDocumentActions} from './GrnDocument';
import CreateGrnButton from './CreateGrnModal';
import GrnDetails from './GrnDetails';
import GrnPostConfirm from './GrnPostConfirm';
import {isPosted,poReceipt} from './grnData';
import type {PurchaseStore} from './usePurchaseStore';
import type {StoreNav,StoreTarget,StoreView} from '../CentralStoreWorkspace';

export const purchaseViews=['purchase-requests','pr-create','pr-edit','pr-details','purchase-orders','po-create','po-edit','po-details','grn','grn-create','grn-direct','grn-edit','grn-details','grn-post','grn-preview'] as const;
export type PurchaseView=typeof purchaseViews[number];
export const isPurchaseView=(v:StoreView):v is PurchaseView=>(purchaseViews as readonly string[]).includes(v);
export const purchaseMenuKey=(v:PurchaseView)=>v.startsWith('pr-')?'purchase-requests':v.startsWith('po-')?'purchase-orders':v.startsWith('grn')?'grn':v;

// jump navigates after a successful save, skipping the unsaved-changes prompt.
type Ctx={target:StoreTarget;store:PurchaseStore;userName:string;go:StoreNav;jump:StoreNav;serial:number;onDirty:(dirty:boolean)=>void};
const find=<T extends {id:string},>(list:T[],id?:string)=>list.find(x=>x.id===id);

export function purchaseHeading(view:PurchaseView,{target,store}:Pick<Ctx,'target'|'store'>):[string,string]{
 const pr=find(store.prs,target.prId),po=find(store.pos,target.poId),grn=find(store.grns,target.grnId);
 switch(view){
  case 'purchase-requests':return ['Purchase Requests','Manage replenishment and procurement requests.'];
  case 'pr-create':return ['Create Purchase Request','Create a draft or submit a replenishment request for review.'];
  case 'pr-edit':return ['Edit Purchase Request',`${pr?.id??''} · Update the saved draft, then save again or submit for review.`];
  case 'pr-details':return [`Purchase Request ${pr?.id??''}`,pr?`${pr.status} · ${pr.source} · ${pr.status==='Approved'?'Read-only approved request.':pr.status==='Draft'?'Draft request.':'Read-only request.'}`:''];
  case 'purchase-orders':return ['Purchase Orders','Create and track supplier orders.'];
  case 'po-create':{const from=find(store.prs,target.prId);return ['Create Purchase Order',from?`From approved request ${from.id} · Review vendor and prices before submission.`:'Manual purchase order · Review vendor and prices before submission.']}
  case 'po-edit':return ['Edit Purchase Order',`${po?.id??''} · Review vendor and prices before submission.`];
  case 'po-details':{if(!po)return ['Purchase Order',''];const waiting=store.grns.some(g=>g.poId===po.id&&['Submitted','Under Verification','Pending Approval'].includes(g.status));return [`Purchase Order ${po.id}`,`${po.status} · Receipt: ${poReceipt(po,store.grns)}${waiting?' · Current GRN awaiting verification.':''}`]}
  case 'grn':return ['Goods Receipt Notes','Record vendor deliveries against a PO or an authorized non-PO exception.'];
  case 'grn-create':return ['GRN Against PO','Receive approved PO items using auto-fetched vendor and order information.'];
  case 'grn-direct':return ['Direct GRN','Manually select goods received without a linked Purchase Order.'];
  case 'grn-edit':return grn?.type==='Direct GRN'?['Direct GRN',`${grn.id} · Manually select goods received without a linked Purchase Order.`]:['GRN Against PO',`${grn?.id??''} · Receive approved PO items using auto-fetched vendor and order information.`];
  case 'grn-details':return ['GRN Details / Verification','View receipt details, verification status and posting history.'];
  case 'grn-post':return ['Confirm GRN Posting','Final read-only review before accepted stock enters inventory.'];
  case 'grn-preview':return [grn&&isPosted(grn)?'Print GRN':'Preview GRN',grn?`${grn.id} · ${grn.status}${isPosted(grn)?' · Final document':' · Non-final document'}`:''];
 }
}

export function purchaseAction(view:PurchaseView,go:StoreNav,{target,store}:Pick<Ctx,'target'|'store'>):React.ReactNode{
 if(view==='grn')return <CreateGrnButton go={go}/>;
 if(view==='grn-preview')return grnDocumentActions(find(store.grns,target.grnId),go);
 const create=view==='purchase-requests'?['Create Purchase Request','pr-create']:view==='purchase-orders'?['Create Purchase Order','po-create']:null;
 return create&&<Button type="primary" icon={<PlusOutlined aria-hidden="true"/>} onClick={()=>go({view:create[1] as StoreView})}>{create[0]}</Button>;
}

export default function PurchaseScreens({view,target,store,userName,go,jump,serial,onDirty}:Ctx&{view:PurchaseView}){
 const pr=find(store.prs,target.prId),po=find(store.pos,target.poId),grn=find(store.grns,target.grnId);
 switch(view){
  case 'purchase-requests':return <PurchaseRequestList key={serial} store={store} go={go}/>;
  case 'pr-create':return <PurchaseRequestForm key={'new'+serial} prefillItemIds={target.itemIds} userName={userName} go={go} onDirty={onDirty} onSave={async(data,submit)=>{const id=await store.savePr(undefined,data,submit);if(id)jump({view:'pr-details',prId:id})}}/>;
  case 'pr-edit':return pr?.status==='Draft'?<PurchaseRequestForm key={pr.id+serial} pr={pr} userName={userName} go={go} onDirty={onDirty} onSave={async(data,submit)=>{const id=await store.savePr(pr.id,data,submit);if(id)jump({view:'pr-details',prId:id})}}/>:<PurchaseRequestDetails pr={pr} store={store} go={go}/>;
  case 'pr-details':return <PurchaseRequestDetails pr={pr} store={store} go={go}/>;
  case 'purchase-orders':return <PurchaseOrderList key={serial} store={store} go={go} initialVendor={target.vendor}/>;
  case 'po-create':{const from=pr?.status==='Approved'?pr:undefined;return <PurchaseOrderForm key={'new'+serial} fromPr={from} go={go} onDirty={onDirty} onSave={async(data,submit)=>{const id=await store.savePo(undefined,data,submit);if(id)jump({view:'po-details',poId:id})}}/>}
  case 'po-edit':return po?.status==='Draft'?<PurchaseOrderForm key={po.id+serial} po={po} go={go} onDirty={onDirty} onSave={async(data,submit)=>{const id=await store.savePo(po.id,data,submit);if(id)jump({view:'po-details',poId:id})}}/>:<PurchaseOrderDetails po={po} store={store} go={go}/>;
  case 'po-details':return <PurchaseOrderDetails po={po} store={store} go={go}/>;
  case 'grn':return <GrnList key={serial} store={store} go={go}/>;
  case 'grn-create':return <GrnPoForm key={'new'+serial} poId={target.poId} store={store} userName={userName} go={go} onDirty={onDirty} onSave={async(data,submit)=>{const id=await store.saveGrn(undefined,data,submit);if(id)jump({view:'grn-details',grnId:id})}}/>;
  case 'grn-direct':return <GrnDirectForm key={'new'+serial} store={store} userName={userName} go={go} onDirty={onDirty} onSave={async(data,submit)=>{const id=await store.saveGrn(undefined,data,submit);if(id)jump({view:'grn-details',grnId:id})}}/>;
  case 'grn-edit':{if(!grn||(grn.status!=='Draft'&&grn.status!=='Submitted'))return <GrnDetails key={grn?.id} grn={grn} store={store} go={go} jump={jump}/>;const save=async(data:Parameters<typeof store.saveGrn>[1],submit:boolean)=>{const id=await store.saveGrn(grn.id,data,submit);if(id)jump({view:'grn-details',grnId:id})};return grn.type==='Direct GRN'?<GrnDirectForm key={grn.id+serial} grn={grn} store={store} userName={userName} go={go} onDirty={onDirty} onSave={save}/>:<GrnPoForm key={grn.id+serial} grn={grn} store={store} userName={userName} go={go} onDirty={onDirty} onSave={save}/>}
  case 'grn-details':return <GrnDetails key={(grn?.id??'')+serial} grn={grn} store={store} go={go} jump={jump}/>;
  case 'grn-post':return <GrnPostConfirm grn={grn} store={store} go={go}/>;
  case 'grn-preview':return <GrnPreview grn={grn} store={store} go={go}/>;
 }
}
