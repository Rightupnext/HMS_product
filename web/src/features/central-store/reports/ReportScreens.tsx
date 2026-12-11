import React from 'react';
import {storeItems} from '../storeData';
import type {PurchaseStore} from '../purchase/usePurchaseStore';
import type {TransactionStore} from '../transactions/useTransactionStore';
import ReportsDashboard,{reportCatalog} from './ReportsDashboard';
import StockStatementReport from './StockStatementReport';
import ItemBatchReport from './ItemBatchReport';
import GrnReport from './GrnReport';
import GrnReportDetails from './GrnReportDetails';
import ReportOutput,{reportOutputActions} from './ReportOutput';
import PurchaseReport,{type PurchaseTab} from './PurchaseReport';
import PurchaseReportDetails from './PurchaseReportDetails';
import VendorReport,{type VendorTab} from './VendorReport';
import VendorReportDetails from './VendorReportDetails';
import IssueReport,{type IssueTab} from './IssueReport';
import IssueReportDetails from './IssueReportDetails';
import AgeingReport,{type AgeingTab} from './AgeingReport';
import AgeingReportDetails from './AgeingReportDetails';
import ConsumptionReport,{type ConsumptionTab} from './ConsumptionReport';
import ConsumptionReportDetails from './ConsumptionReportDetails';
import type {GrnTab} from './GrnReport';
import type {StoreNav,StoreTarget,StoreView} from '../CentralStoreWorkspace';

export const reportViews=['reports','report-stock','report-stock-item','report-grn','report-grn-details','report-output','report-purchase','report-po-details','report-vendor','report-vendor-details','report-issue','report-issue-details','report-ageing','report-ageing-item','report-consumption','report-consumption-item'] as const;
export type ReportView=typeof reportViews[number];
export const isReportView=(v:StoreView):v is ReportView=>(reportViews as readonly string[]).includes(v);
const parentOf:Partial<Record<ReportView,ReportView>>={'report-stock-item':'report-stock','report-grn-details':'report-grn','report-po-details':'report-purchase','report-vendor-details':'report-vendor','report-issue-details':'report-issue','report-ageing-item':'report-ageing','report-consumption-item':'report-consumption','report-output':'reports'};
export const reportMenuKey=(v:ReportView)=>parentOf[v]??v;
const detail='Read-only report detail · source transactions remain in their existing modules.';

export function reportHeading(view:ReportView,target:StoreTarget,store:PurchaseStore):[string,string]{
 const tab=target.reportTab;
 switch(view){
  case 'reports':return ['Store Reports','Explore seven independent operational reports. Each report has its own filters and document outputs.'];
  case 'report-stock':return ['Stock Statement','Recorded balances and posted movements for the selected stock snapshot.'];
  case 'report-stock-item':return [`${storeItems.find(i=>i.id===target.itemId)?.name??'Item'} — Item / Batch Stock Details`,detail];
  case 'report-grn':return [tab==='daily'?'Daily GRN Summary':tab==='monthly'?'Monthly GRN Summary':'GRN Reports','Receipt quantities, inspection outcomes and approval status remain separate.'];
  case 'report-purchase':return [tab==='trend'?'Purchase Trend Analysis':'Purchase Report','Compare order commitments with accepted quantities from posted GRNs.'];
  case 'report-po-details':return [`${target.poId??'Purchase Order'} — Purchase Order Details`,detail];
  case 'report-vendor':return [tab==='comparison'?'Vendor Purchase Comparison':'Vendor-wise Purchase Report','The same purchase source, grouped by vendor for the selected period.'];
  case 'report-vendor-details':return [`${target.vendor??'Vendor'} — Vendor Purchase Details`,detail];
  case 'report-issue':return [tab==='department'?'Department-wise Issue Analysis':'Issue Report','Confirmed stock issues to departments, with returns shown separately.'];
  case 'report-issue-details':return [`${target.issueId??'Issue'} — Issue Transaction Details`,detail];
  case 'report-ageing':return [tab==='distribution'?'Stock Ageing Distribution':tab==='risk'?'Stock Expiry Risk':'Stock Ageing Report','Stock age from posted receipt dates, with expiry assessed separately.'];
  case 'report-ageing-item':return [`${storeItems.find(i=>i.id===target.itemId)?.name??'Item'} — Item / Batch Ageing Details`,detail];
  case 'report-consumption':return [tab==='monthly'?'Monthly Recorded Usage Trend':tab==='department'?'Department-wise Recorded Usage':'Consumption Analysis','Recorded net issue quantities; actual clinical consumption is not recorded here.'];
  case 'report-consumption-item':return [`${storeItems.find(i=>i.id===target.itemId)?.name??'Item'} — Item-wise Recorded Usage`,detail];
  case 'report-grn-details':return [`${store.grns.find(g=>g.id===target.grnId)?.id??'GRN'} — Details / Receipt View`,detail];
  case 'report-output':return ['Report Output / Preview',target.report?`${target.report.title} · selected filters and period are shown in the report.`:''];
  default:{const r=reportCatalog.find(x=>x.view===view);return [r?.title??'Store Report',r?.description??''];}
 }
}
export const reportAction=(view:ReportView,target:StoreTarget,go:StoreNav):React.ReactNode=>view==='report-output'?reportOutputActions(target.report,target.reportBack,go):null;

export default function ReportScreens({view,target,store,transactions,go,serial}:{view:ReportView;target:StoreTarget;store:PurchaseStore;transactions:TransactionStore;go:StoreNav;serial:number}){
 const tab=target.reportTab;
 switch(view){
  case 'reports':return <ReportsDashboard go={go}/>;
  case 'report-stock':return <StockStatementReport key={serial} go={go}/>;
  case 'report-stock-item':return <ItemBatchReport key={target.itemId} itemId={target.itemId} go={go}/>;
  case 'report-grn':return <GrnReport key={(tab??'summary')+serial} tab={(tab??'summary') as GrnTab} store={store} go={go}/>;
  case 'report-purchase':return <PurchaseReport key={(tab??'summary')+serial} tab={(tab??'summary') as PurchaseTab} store={store} go={go}/>;
  case 'report-po-details':return <PurchaseReportDetails poId={target.poId} store={store} go={go}/>;
  case 'report-vendor':return <VendorReport key={(tab??'summary')+serial} tab={(tab??'summary') as VendorTab} store={store} go={go}/>;
  case 'report-vendor-details':return <VendorReportDetails vendor={target.vendor} store={store} go={go}/>;
  case 'report-issue':return <IssueReport key={(tab??'summary')+serial} tab={(tab??'summary') as IssueTab} store={transactions} go={go}/>;
  case 'report-issue-details':return <IssueReportDetails issueId={target.issueId} store={transactions} go={go}/>;
  case 'report-ageing':return <AgeingReport key={(tab??'summary')+serial} tab={(tab??'summary') as AgeingTab} go={go}/>;
  case 'report-ageing-item':return <AgeingReportDetails key={target.itemId} itemId={target.itemId} go={go}/>;
  case 'report-consumption':return <ConsumptionReport key={(tab??'summary')+serial} tab={(tab??'summary') as ConsumptionTab} store={transactions} go={go}/>;
  case 'report-consumption-item':return <ConsumptionReportDetails key={target.itemId} itemId={target.itemId} store={transactions} go={go}/>;
  case 'report-grn-details':return <GrnReportDetails grnId={target.grnId} store={store} go={go}/>;
  case 'report-output':return <ReportOutput doc={target.report} back={target.reportBack} go={go}/>;
 }
}
