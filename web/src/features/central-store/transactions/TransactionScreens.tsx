import React from 'react';
import {Button} from 'antd';
import {PlusOutlined} from '@ant-design/icons';
import type {Indent} from '../indentData';
import StockIssueList from './StockIssueList';
import StockIssueForm from './StockIssueForm';
import StockIssueDetails from './StockIssueDetails';
import IssueReturnList from './IssueReturnList';
import IssueReturnForm from './IssueReturnForm';
import IssueReturnDetails from './IssueReturnDetails';
import DepartmentStockList from './DepartmentStockList';
import DepartmentStockDetails from './DepartmentStockDetails';
import StockMovementList from './StockMovementList';
import StockMovementDetails from './StockMovementDetails';
import StockAdjustmentList from './StockAdjustmentList';
import StockAdjustmentForm from './StockAdjustmentForm';
import StockAdjustmentDetails from './StockAdjustmentDetails';
import {storeMovements} from '../storeData';
import {statusLabel} from './adjData';
import type {AdjustmentStore} from './useAdjustmentStore';
import type {PurchaseStore} from '../purchase/usePurchaseStore';
import {isConfirmed} from './txData';
import type {TransactionStore} from './useTransactionStore';
import type {StoreNav,StoreTarget,StoreView} from '../CentralStoreWorkspace';

export const txViews=['issue','issue-create','issue-edit','issue-details','returns','return-create','return-edit','return-details','dept-stock','dept-stock-details','movements','movement-details','adjustment','adjustment-create','adjustment-edit','adjustment-details'] as const;
export type TxView=typeof txViews[number];
export const isTxView=(v:StoreView):v is TxView=>(txViews as readonly string[]).includes(v);
export const txMenuKey=(v:TxView)=>v.startsWith('issue')?'issue':v.startsWith('return')?'returns':v.startsWith('movement')?'movements':v.startsWith('adjustment')?'adjustment':'dept-stock';

// jump navigates after a successful save, skipping the unsaved-changes prompt.
type Ctx={target:StoreTarget;store:TransactionStore;adjustments:AdjustmentStore;purchase:PurchaseStore;indents:Indent[];userName:string;go:StoreNav;jump:StoreNav;serial:number;onDirty:(dirty:boolean)=>void};

export function txHeading(view:TxView,{target,store,adjustments}:Pick<Ctx,'target'|'store'|'adjustments'>):[string,string]{
 const adj=adjustments.adjustments.find(a=>a.id===target.adjustmentId),mov=storeMovements.find(m=>m.id===target.movementId);
 const issue=store.issues.find(i=>i.id===target.issueId),ret=store.returns.find(r=>r.id===target.returnId);
 switch(view){
  case 'issue':return ['Stock Issue','Issue approved indent items to hospital departments.'];
  case 'issue-create':return ['Create Stock Issue','Select an approved indent and issue only the quantities still due.'];
  case 'issue-edit':return ['Edit Stock Issue',`${issue?.id??''} · Draft · no inventory effect until confirmed.`];
  case 'issue-details':return [issue?.id??'Stock Issue',!issue?'':isConfirmed(issue)?`Confirmed issue · ${issue.status} against the approved indent.`:issue.status==='Draft'?'Draft issue · no inventory effect until confirmed.':'Cancelled draft · no inventory effect.'];
  case 'returns':return ['Issue Return','Record and verify goods returned by departments.'];
  case 'return-create':return ['Create Issue Return','Select a confirmed issue. Returned goods require inspection.'];
  case 'return-edit':return ['Edit Issue Return',`${ret?.id??''} · Draft return · returned goods require inspection.`];
  case 'return-details':return [ret?.id??'Issue Return',!ret?'':ret.status==='Pending Verification'?'Pending Verification · inspect quantities and condition before accepting.':ret.status==='Draft'?'Draft · not yet submitted for verification.':`${ret.status} · verified by ${ret.verifiedBy??'store staff'}.`];
  case 'dept-stock':return ['Department-wise Stock','Read-only balances from confirmed issues and accepted returns.'];
  case 'dept-stock-details':return [`${target.department??'Department'} — Department Stock`,'Recorded issue balances · physical stock has not been verified.'];
  case 'movements':return ['Stock Movement','Available Central Store ledger · confirmed stock changes only.'];
  case 'movement-details':return [mov?.no??'Stock Movement','Read-only posted inventory transaction.'];
  case 'adjustment':return ['Stock Adjustment','Review stock discrepancies and authorized corrections.'];
  case 'adjustment-create':return ['Create Stock Adjustment','Record the count discrepancy and submit it for independent approval.'];
  case 'adjustment-edit':return ['Edit Stock Adjustment',`${adj?.id??''} · Draft · stock remains unchanged.`];
  case 'adjustment-details':return [adj?.id??'Stock Adjustment',!adj?'':adj.posted?`${statusLabel(adj)} · ledger updated once.`:adj.status==='Approved'?'Approved · awaiting authorized posting · stock remains unchanged.':`${adj.status} · stock remains unchanged.`];
 }
}

export function txAction(view:TxView,go:StoreNav):React.ReactNode{
 const create=view==='issue'?['Create Stock Issue','issue-create']:view==='returns'?['Create Issue Return','return-create']:view==='adjustment'?['Create Stock Adjustment','adjustment-create']:null;
 return create&&<Button type="primary" icon={<PlusOutlined aria-hidden="true"/>} onClick={()=>go({view:create[1] as StoreView})}>{create[0]}</Button>;
}

export default function TransactionScreens({view,target,store,adjustments,purchase,indents,userName,go,jump,serial,onDirty}:Ctx&{view:TxView}){
 const issue=store.issues.find(i=>i.id===target.issueId),ret=store.returns.find(r=>r.id===target.returnId);
 const savedIssue=async(work:Promise<string|undefined>)=>{const id=await work;if(id)jump({view:'issue-details',issueId:id})};
 switch(view){
  case 'issue':return <StockIssueList key={serial} store={store} indents={indents} go={go}/>;
  case 'issue-create':return <StockIssueForm key={'new'+serial} indentId={target.indentId} store={store} indents={indents} userName={userName} go={go} onDirty={onDirty} onSave={(data,confirm)=>savedIssue(store.saveIssue(undefined,data,confirm))}/>;
  case 'issue-edit':return issue?.status==='Draft'?<StockIssueForm key={issue.id+serial} issue={issue} store={store} indents={indents} userName={userName} go={go} onDirty={onDirty} onSave={(data,confirm)=>savedIssue(store.saveIssue(issue.id,data,confirm))}/>:<StockIssueDetails issue={issue} store={store} indents={indents} go={go}/>;
  case 'issue-details':return <StockIssueDetails issue={issue} store={store} indents={indents} go={go}/>;
  case 'returns':return <IssueReturnList key={serial} store={store} go={go}/>;
  case 'return-create':return <IssueReturnForm key={'new'+serial} issueId={target.issueId} store={store} userName={userName} go={go} onDirty={onDirty} onSave={async(data,submit)=>{const id=await store.saveReturn(undefined,data,submit);if(id)jump({view:'return-details',returnId:id})}}/>;
  case 'return-edit':return ret?.status==='Draft'?<IssueReturnForm key={ret.id+serial} ret={ret} store={store} userName={userName} go={go} onDirty={onDirty} onSave={async(data,submit)=>{const id=await store.saveReturn(ret.id,data,submit);if(id)jump({view:'return-details',returnId:id})}}/>:<IssueReturnDetails ret={ret} store={store} go={go}/>;
  case 'return-details':return <IssueReturnDetails key={(ret?.id??'')+serial} ret={ret} store={store} go={go}/>;
  case 'dept-stock':return <DepartmentStockList key={serial} store={store} go={go}/>;
  case 'dept-stock-details':return <DepartmentStockDetails key={target.department} department={target.department} store={store} go={go}/>;
  case 'movements':return <StockMovementList key={serial} go={go}/>;
  case 'movement-details':return <StockMovementDetails movementId={target.movementId} purchase={purchase} store={store} adjustments={adjustments} go={go}/>;
  case 'adjustment':return <StockAdjustmentList key={serial} store={adjustments} go={go}/>;
  case 'adjustment-create':return <StockAdjustmentForm key={'new'+serial} itemId={target.itemId} userName={userName} go={go} onDirty={onDirty} onSave={async(data,submit)=>{const id=await adjustments.saveAdjustment(undefined,data,submit);if(id)jump({view:'adjustment-details',adjustmentId:id})}}/>;
  case 'adjustment-edit':{const adj=adjustments.adjustments.find(a=>a.id===target.adjustmentId);return adj?.status==='Draft'?<StockAdjustmentForm key={adj.id+serial} adj={adj} userName={userName} go={go} onDirty={onDirty} onSave={async(data,submit)=>{const id=await adjustments.saveAdjustment(adj.id,data,submit);if(id)jump({view:'adjustment-details',adjustmentId:id})}}/>:<StockAdjustmentDetails adj={adj} store={adjustments} userName={userName} go={go}/>}
  case 'adjustment-details':{const adj=adjustments.adjustments.find(a=>a.id===target.adjustmentId);return <StockAdjustmentDetails key={(adj?.id??'')+serial} adj={adj} store={adjustments} userName={userName} go={go}/>}
 }
}
