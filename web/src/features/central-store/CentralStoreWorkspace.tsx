import {TopbarGreeting} from '../../shared/ui/ShellChrome';
import {PasswordReset} from '../account-settings/AccountSettings';
import React,{useEffect,useRef,useState} from 'react';
import {Alert,App,Button as AntButton,Card,Spin,Descriptions,Dropdown,Menu as AntMenu,Modal,Table,Tag} from 'antd';
import {AppstoreOutlined,AuditOutlined,BarChartOutlined,DatabaseOutlined,ExportOutlined,FileAddOutlined,FileSearchOutlined,HistoryOutlined,InboxOutlined,LockOutlined,LogoutOutlined,RollbackOutlined,ShopOutlined,ShoppingCartOutlined,SwapOutlined,TagsOutlined,TeamOutlined,UserOutlined,EnvironmentOutlined,ContainerOutlined,PlusOutlined} from '@ant-design/icons';
import {Button} from '../../shared/ui/controls';
import {Bell,ChevronDown,ChevronRight,ClipboardList,LayoutDashboard,Menu,Settings,ShieldCheck} from '../../shared/ui/icons';
import LiveClock from '../../shared/ui/LiveClock';
import {DataSourceBadge} from '../../shared/ui';
import StoreDashboard from './StoreDashboard';
import InventoryList,{type InventoryFilter} from './InventoryList';
import InventoryItemDetails from './InventoryItemDetails';
import BatchDetails from './BatchDetails';
import StockMovementHistory from './StockMovementHistory';
import ModulePlaceholder from './ModulePlaceholder';
import IndentList from './IndentList';
import IndentForm from './IndentForm';
import IndentDetails from './IndentDetails';
import DeleteIndentConfirm from './DeleteIndentConfirm';
import {nextIndentId,nowStamp,readIndents,writeIndents,type Indent} from './indentData';
import {attentionItems,itemBatches,storeItems,storeToday} from './storeData';
import PurchaseScreens,{isPurchaseView,purchaseAction,purchaseHeading,purchaseMenuKey,type PurchaseView} from './purchase/PurchaseScreens';
import {usePurchaseStore} from './purchase/usePurchaseStore';
import TransactionScreens,{isTxView,txAction,txHeading,txMenuKey,type TxView} from './transactions/TransactionScreens';
import {useTransactionStore} from './transactions/useTransactionStore';
import {useAdjustmentStore} from './transactions/useAdjustmentStore';
import ReportScreens,{isReportView,reportAction,reportHeading,reportMenuKey,type ReportView} from './reports/ReportScreens';
import type {ReportDoc} from './reports/reportData';
import MasterScreens,{isMasterView,masterAction,masterHeading,masterMenuKey,type MasterView} from './master/MasterScreens';
import {useMasterStore} from './master/useMasterStore';
import {lastSnapshot,loadServerSnapshot,onSnapshot,serverMode,useRemote} from './serverSync';
import './central-store.css';

export type StoreView='dashboard'|'notifications'|'inventory'|'item'|'batch'|'movement'|'indents'|'indent-create'|'indent-edit'|'indent-details'|'indent-delete'|'purchase-requests'|'pr-create'|'pr-edit'|'pr-details'|'purchase-orders'|'po-create'|'po-edit'|'po-details'|'grn'|'grn-create'|'grn-direct'|'grn-preview'|'grn-edit'|'grn-details'|'grn-post'|'issue'|'issue-create'|'issue-edit'|'issue-details'|'returns'|'return-create'|'return-edit'|'return-details'|'dept-stock'|'dept-stock-details'|'movements'|'movement-details'|'adjustment-create'|'adjustment-edit'|'adjustment-details'|'adjustment'|'reports'|'report-stock'|'report-stock-item'|'report-grn'|'report-grn-details'|'report-output'|'report-purchase'|'report-po-details'|'report-vendor'|'report-vendor-details'|'report-issue'|'report-issue-details'|'report-ageing'|'report-ageing-item'|'report-consumption'|'report-consumption-item'|'item-master'|'item-create'|'item-edit'|'item-details'|'category-master'|'category-create'|'category-edit'|'category-details'|'vendor-create'|'vendor-edit'|'vendor-details'|'location-create'|'location-edit'|'location-details'|'supplier-master'|'location-master'|'profile';
export type StoreTarget={view:StoreView;itemId?:string;batchId?:string;indentId?:string;prId?:string;poId?:string;grnId?:string;itemIds?:string[];issueId?:string;returnId?:string;department?:string;movementId?:string;adjustmentId?:string;report?:ReportDoc;reportBack?:StoreTarget;reportTab?:string;vendor?:string;categoryId?:string;category?:string;vendorId?:string;locationId?:string;location?:string;filter?:InventoryFilter};
export type StoreNav=(target:StoreTarget)=>void;

const titles:Record<Exclude<StoreView,PurchaseView|TxView|ReportView|MasterView>,[string,string]>={
 dashboard:['Central Store Dashboard','Monitor inventory, procurement and department supplies.'],
 notifications:['Store Notifications','Stock, expiry and approval alerts for the central store.'],
 inventory:['Inventory Management','View and manage available stock across store locations.'],
 item:['Inventory Item Details',''],
 batch:['Batch Details',''],
 movement:['Stock Movement History',''],
 indents:['Department Indents','Manage stock requests from hospital departments.'],
 'indent-create':['Create Indent','Add the requested items, save a draft or submit for Central Store review.'],
 'indent-edit':['Edit Draft Indent','Update the saved draft, then save again or submit for Central Store review.'],
 'indent-details':['Indent',''],
 'indent-delete':['Department Indents','Draft deletion confirmation'],
 profile:['Profile','Your central store account details.']
};
const groupOf=(v:StoreView)=>isPurchaseView(v)?'purchase-group':v==='dashboard'||v==='notifications'?'dashboard-group':['inventory','item','batch','movement'].includes(v)?'inventory-group':v.startsWith('indent')?'indent-group':isTxView(v)?'transaction-group':isReportView(v)?'report-group':(isMasterView(v)||v.endsWith('-master'))?'master-group':'settings-group';

export default function CentralStoreWorkspace({userName,userEmail='',onLogout}:{userName:string;userEmail?:string;onLogout:()=>Promise<void>}){
 const [nav,setNav]=useState<StoreTarget>({view:'dashboard'}),[itemId,setItemId]=useState(storeItems[0]?.id??''),[batchId,setBatchId]=useState(itemBatches(storeItems[0]?.id??'')[0]?.id??''),[serial,setSerial]=useState(0);
 const [openKeys,setOpenKeys]=useState<string[]>(['dashboard-group']),[sidebar,setSidebar]=useState(false),[logoutOpen,setLogoutOpen]=useState(false),[read,setRead]=useState(false),[passwordOpen,setPasswordOpen]=useState(false);
 const headingRef=useRef<HTMLHeadingElement>(null);
 const {message}=App.useApp();
 const remote=useRemote();
 // Server mode: every record comes from the API snapshot; nothing is kept in the browser.
 const [loadState,setLoadState]=useState<'ready'|'loading'|'failed'>(serverMode&&!lastSnapshot()?'loading':'ready'),[loadError,setLoadError]=useState('');
 const [indents,setIndents]=useState<Indent[]>(()=>serverMode?lastSnapshot()?.indents??[]:readIndents()),[indentId,setIndentId]=useState(''),[dirty,setDirty]=useState(false);
 const indent=indents.find(i=>i.id===indentId);
 // The master store runs first so saved item master edits exist before stock is replayed.
 const master=useMasterStore(userName);
 const purchase=usePurchaseStore(userName);
 // Created after the purchase store so posted GRN batches exist before issues are re-applied.
 const transactions=useTransactionStore(userName,indents,setIndents);
 const adjustments=useAdjustmentStore(userName);
 useEffect(()=>{if(!serverMode)writeIndents(indents)},[indents]);
 useEffect(()=>serverMode?onSnapshot(s=>setIndents(s.indents)):undefined,[]);
 const loadServer=()=>{setLoadState('loading');loadServerSnapshot().then(()=>setLoadState('ready'),e=>{setLoadError(e instanceof Error?e.message:'The central store records could not be loaded.');setLoadState('failed')})};
 useEffect(()=>{if(serverMode)loadServer()},[]);
 useEffect(()=>{if(!dirty)return;const guard=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=''};window.addEventListener('beforeunload',guard);return()=>window.removeEventListener('beforeunload',guard)},[dirty]);
 const view=nav.view,item=storeItems.find(i=>i.id===itemId),initials=userName.split(/\s+/).filter(Boolean).slice(0,2).map(n=>n[0]).join('').toUpperCase();
 useEffect(()=>{setOpenKeys([groupOf(view)])},[view]);
 const commit:StoreNav=target=>{setDirty(false);if(target.indentId)setIndentId(target.indentId);if(target.itemId){setItemId(target.itemId);if(!target.batchId)setBatchId(itemBatches(target.itemId)[0]?.id??'')}if(target.batchId)setBatchId(target.batchId);setNav(target);setSerial(s=>s+1);setSidebar(false);window.scrollTo({top:0});requestAnimationFrame(()=>headingRef.current?.focus())};
 const go:StoreNav=target=>{if(dirty)Modal.confirm({title:'Discard unsaved changes?',content:'Saved records remain unchanged.',okText:'Discard changes',cancelText:'Keep editing',onOk:()=>commit(target)});else commit(target)};
 async function saveIndent(data:Omit<Indent,'id'|'date'|'requestedBy'|'status'|'activity'>,submit:boolean){
  if(serverMode){const existingNo=view==='indent-edit'?indent?.id:undefined;const r=await remote(existingNo?'PUT':'POST',existingNo?`/indents/${existingNo}`:'/indents',{data,submit},r=>submit?`${r.id} submitted for Central Store review.`:`${r.id} saved as draft.`);if(r?.id)commit({view:'indent-details',indentId:r.id});return}
  const at=nowStamp(),existing=view==='indent-edit'?indent:undefined,id=existing?.id??nextIndentId(indents);
  const activity=[...(existing?.activity??[]),{at,activity:existing?'Draft updated':'Created / Draft saved',staff:userName,details:'Draft saved; no stock reserved.'},...(submit?[{at,activity:'Submitted',staff:userName,details:'Request sent to Central Store review.'}]:[])];
  const next:Indent={...data,id,date:existing?.date??storeToday,requestedBy:existing?.requestedBy??userName,status:submit?'Submitted':'Draft',activity};
  setIndents(all=>existing?all.map(i=>i.id===id?next:i):[next,...all]);
  message.success(submit?`${id} submitted for Central Store review.`:`${id} saved as draft.`);
  commit({view:'indent-details',indentId:id});
 }
 async function decideIndent(id:string,approve:boolean,lines:{itemId:string;approved:number}[],reason:string){
  const i=indents.find(x=>x.id===id);if(!i||!['Submitted','Under Review'].includes(i.status))return false;
  if(!approve&&!reason.trim()){message.error('Enter a rejection reason.');return false}
  if(approve&&(lines.length!==i.items.length||new Set(lines.map(l=>l.itemId)).size!==i.items.length||lines.some(l=>!Number.isInteger(l.approved)||l.approved<0||!i.items.some(x=>x.itemId===l.itemId)||l.approved>(i.items.find(x=>x.itemId===l.itemId)?.requested??0))||!lines.some(l=>l.approved>0))){message.error('Review each approved quantity; it cannot exceed the request.');return false}
  if(serverMode)return !!(await remote('POST',`/indents/${id}/decision`,{approve,lines,reason},approve?'Indent approved. Continue to stock issue.':'Indent rejected.'));
  setIndents(all=>all.map(x=>x.id===id?{...x,status:approve?'Approved':'Rejected',items:x.items.map(l=>({...l,approved:approve?lines.find(a=>a.itemId===l.itemId)?.approved:l.approved})),activity:[...x.activity,{at:nowStamp(),activity:approve?'Reviewed / Approved':'Rejected',staff:userName,details:approve?lines.map(l=>l.itemId+': '+l.approved+' approved').join('; ')+(reason?' · '+reason:''):reason}]}:x));message.success(approve?'Indent approved. Continue to stock issue.':'Indent rejected.');return true;
 }
 function submitIndent(id:string){const target=indents.find(i=>i.id===id);if(!target||target.status!=='Draft')return;if(!target.department||!target.requiredBy||!target.items.length||target.items.some(l=>!l.requested)){message.error('Complete the draft before submitting.');commit({view:'indent-edit',indentId:id});return}Modal.confirm({title:`Submit ${id}?`,content:'Submitted indents are read-only for requesters. Stock is not reserved until the issue is confirmed.',okText:'Submit Indent',onOk:async()=>{if(serverMode){await remote('POST',`/indents/${id}/submit`,undefined,`${id} submitted for Central Store review.`);return}setIndents(all=>all.map(i=>i.id===id?{...i,status:'Submitted',activity:[...i.activity,{at:nowStamp(),activity:'Submitted',staff:userName,details:'Request sent to Central Store review.'}]}:i));message.success(`${id} submitted for Central Store review.`)}})}
 async function deleteIndent(id:string){if(serverMode){if(await remote('DELETE',`/indents/${id}`,undefined,`Draft ${id} deleted. Inventory unchanged.`))commit({view:'indents'});return}setIndents(all=>all.filter(i=>!(i.id===id&&i.status==='Draft')));message.success(`Draft ${id} deleted. Inventory unchanged.`);commit({view:'indents'})}
 const [baseTitle,description]=isPurchaseView(view)?purchaseHeading(view,{target:nav,store:purchase}):isTxView(view)?txHeading(view,{target:nav,store:transactions,adjustments}):isReportView(view)?reportHeading(view,nav,purchase):isMasterView(view)?masterHeading(view,nav,master):titles[view],title=view==='indent-details'?`Indent ${indentId}`:baseTitle;
 const subtitle=view==='item'||view==='movement'?`${item?.name} · ${itemId} · ${item?.location}${view==='movement'?' · Unit: '+item?.unit:''}`:view==='batch'?`${item?.name} · ${itemId} · Batch ${batchId}`:view==='indent-details'?(indent?`${indent.department} · ${indent.status} · Read-only request and issue history`:''):description;
 const pendingIndents=indents.filter(i=>['Submitted','Under Review'].includes(i.status));
 const unread=read?0:attentionItems.length+pendingIndents.length;
 useEffect(()=>setRead(false),[indents.map(i=>i.id+':'+i.status).join('|')]);
 const menuItems=[
  {key:'dashboard-group',label:'Dashboard',icon:<LayoutDashboard size={18}/>,children:[{key:'dashboard',label:'Overview',icon:<LayoutDashboard size={15}/>},{key:'notifications',label:'Store Notifications',icon:<Bell size={15}/>}]},
  {key:'inventory-group',label:<span className="long-menu-label">Inventory Management</span>,icon:<DatabaseOutlined aria-hidden="true"/>,children:[{key:'inventory',label:'Inventory List',icon:<AppstoreOutlined aria-hidden="true"/>},{key:'item',label:'Item Details',icon:<FileSearchOutlined aria-hidden="true"/>},{key:'batch',label:'Batch Details',icon:<TagsOutlined aria-hidden="true"/>},{key:'movement',label:'Stock Movement History',icon:<HistoryOutlined aria-hidden="true"/>}]},
  {key:'indent-group',label:'Department Indents',icon:<ClipboardList size={18}/>,children:[{key:'indents',label:'Indent List',icon:<ClipboardList size={15}/>},{key:'indent-create',label:'Create Indent',icon:<PlusOutlined aria-hidden="true"/>}]},
  {key:'purchase-group',label:<span className="long-menu-label">Purchase Management</span>,icon:<ShoppingCartOutlined aria-hidden="true"/>,children:[{key:'purchase-requests',label:'Purchase Requests',icon:<FileAddOutlined aria-hidden="true"/>},{key:'purchase-orders',label:'Purchase Orders',icon:<ContainerOutlined aria-hidden="true"/>},{key:'grn',label:'Goods Receipt (GRN)',icon:<InboxOutlined aria-hidden="true"/>}]},
  {key:'transaction-group',label:'Stock Transactions',icon:<SwapOutlined aria-hidden="true"/>,children:[{key:'issue',label:'Stock Issue',icon:<ExportOutlined aria-hidden="true"/>},{key:'returns',label:'Issue Return',icon:<RollbackOutlined aria-hidden="true"/>},{key:'dept-stock',label:'Department-wise Stock',icon:<TeamOutlined aria-hidden="true"/>},{key:'movements',label:'Stock Movement',icon:<HistoryOutlined aria-hidden="true"/>},{key:'adjustment',label:'Stock Adjustment',icon:<AuditOutlined aria-hidden="true"/>}]},
  {key:'report-group',label:'Store Reports',icon:<BarChartOutlined aria-hidden="true"/>,children:[{key:'reports',label:'All Reports',icon:<BarChartOutlined aria-hidden="true"/>},{key:'report-stock',label:'Stock Statement',icon:<FileSearchOutlined aria-hidden="true"/>},{key:'report-grn',label:'GRN Reports',icon:<InboxOutlined aria-hidden="true"/>},{key:'report-purchase',label:'Purchase Report',icon:<ShoppingCartOutlined aria-hidden="true"/>},{key:'report-vendor',label:<span className="long-menu-label">Vendor-wise Purchase Report</span>,icon:<TeamOutlined aria-hidden="true"/>},{key:'report-issue',label:'Issue Report',icon:<ExportOutlined aria-hidden="true"/>},{key:'report-ageing',label:'Stock Ageing',icon:<HistoryOutlined aria-hidden="true"/>},{key:'report-consumption',label:'Consumption Analysis',icon:<BarChartOutlined aria-hidden="true"/>}]},
  {key:'master-group',label:'Master Management',icon:<ShopOutlined aria-hidden="true"/>,children:[{key:'item-master',label:'Item Master',icon:<AppstoreOutlined aria-hidden="true"/>},{key:'category-master',label:'Item Category Master',icon:<TagsOutlined aria-hidden="true"/>},{key:'supplier-master',label:'Vendor Master',icon:<TeamOutlined aria-hidden="true"/>},{key:'location-master',label:<span className="long-menu-label">Store Location Master</span>,icon:<EnvironmentOutlined aria-hidden="true"/>}]},
 ];
 function onMenu(key:string){if(key==='logout'){setLogoutOpen(true);setSidebar(false);return}if(key==='password'){go({view:'profile'});return}go({view:key as StoreView,itemId:key==='item'||key==='batch'||key==='movement'?itemId:undefined,batchId:key==='batch'?batchId:undefined})}
 function body():React.ReactNode{
  if(isMasterView(view))return <MasterScreens view={view} target={nav} store={master} deps={{indents,prs:purchase.prs,pos:purchase.pos,grns:purchase.grns,issues:transactions.issues,returns:transactions.returns,adjustments:adjustments.adjustments}} go={go} jump={commit} serial={serial} onDirty={setDirty}/>;
  if(isReportView(view))return <ReportScreens view={view} target={nav} store={purchase} transactions={transactions} go={go} serial={serial}/>;
  if(isTxView(view))return <TransactionScreens view={view} target={nav} store={transactions} adjustments={adjustments} purchase={purchase} indents={indents} userName={userName} go={go} jump={commit} serial={serial} onDirty={setDirty}/>;
  if(isPurchaseView(view))return <PurchaseScreens view={view} target={nav} store={purchase} userName={userName} go={go} jump={commit} serial={serial} onDirty={setDirty}/>;
  switch(view){
   case 'dashboard':return <StoreDashboard go={go}/>;
   case 'inventory':return <InventoryList key={serial} go={go} initialFilter={nav.filter} initialLocation={nav.location}/>;
   case 'item':return <InventoryItemDetails itemId={itemId} go={go}/>;
   case 'batch':return <BatchDetails itemId={itemId} batchId={batchId} go={go}/>;
   case 'movement':return <StockMovementHistory key={itemId} itemId={itemId} go={go}/>;
   case 'indents':return <IndentList key={serial} indents={indents} go={go} onSubmit={submitIndent}/>;
   case 'indent-create':return <IndentForm key={'new'+serial} userName={userName} go={go} onSave={saveIndent} onDirty={setDirty}/>;
   case 'indent-edit':return indent?.status==='Draft'?<IndentForm key={indent.id+serial} indent={indent} userName={userName} go={go} onSave={saveIndent} onDirty={setDirty}/>:<IndentDetails key={indent?.id+String(serial)} indent={indent} go={go} onSubmit={submitIndent} onDecision={decideIndent}/>;
   case 'indent-details':return <IndentDetails key={indent?.id+String(serial)} indent={indent} go={go} onSubmit={submitIndent} onDecision={decideIndent}/>;
   case 'indent-delete':return <DeleteIndentConfirm indent={indent} go={go} onDelete={deleteIndent}/>;
   case 'notifications':return <><Card className="cs-card" title="Department indent requests"><Table rowKey="id" pagination={{pageSize:10,showTotal:(n,range)=>`Showing ${range[0]}–${range[1]} of ${n} records`}} dataSource={pendingIndents} columns={[{title:'Indent',dataIndex:'id'},{title:'Department',dataIndex:'department'},{title:'Status',dataIndex:'status',render:value=><Tag color="blue">{value}</Tag>},{title:'Action',render:(_,i)=><AntButton type="primary" onClick={()=>go({view:'indent-details',indentId:i.id})}>Review</AntButton>}]}/></Card><Card className="cs-card" title={<span>Unread notifications <span className="count">{unread}</span></span>} extra={<AntButton disabled={!unread} onClick={()=>setRead(true)}>Mark all as read</AntButton>}><Table className="cs-table" rowKey="itemId" pagination={false} dataSource={attentionItems} scroll={{x:640}} columns={[{title:'Alert',dataIndex:'title',render:(v:string)=><strong>{v}</strong>},{title:'Details',dataIndex:'detail'},{title:'Status',render:()=><Tag color={read?'default':'purple'}>{read?'Read':'Unread'}</Tag>},{title:'Action',render:(_:unknown,a:typeof attentionItems[number])=><AntButton onClick={()=>go(a.batchId?{view:'batch',itemId:a.itemId,batchId:a.batchId}:{view:'item',itemId:a.itemId})}>{a.action}</AntButton>}]}/></Card></>;
   case 'profile':return <Card className="cs-card cs-info-card" title="Account details"><Descriptions layout="vertical" column={{xs:1,md:2}} colon={false} items={[{key:'n',label:'Name',children:userName},{key:'r',label:'Role',children:'Store Manager'},{key:'w',label:'Workspace',children:'Central Store & Procurement'},{key:'l',label:'Store Location',children:'Central Store'}]}/></Card>;
   default:return <ModulePlaceholder title={title} go={go}/>;
  }
 }
 return <div className="app-shell central-store font-sans antialiased">
  {sidebar&&<Button className="sidebar-scrim" aria-label="Close navigation" onClick={()=>setSidebar(false)}/>}
  <aside className={'sidebar '+(sidebar?'open':'')}>
   <div className="brand"><span className="hms-brand" aria-label="HMS"><span className="hms-brand-mark">+</span><span className="hms-brand-text">HMS<small>Hospital Management</small></span></span></div>
   <div className="workspace-label">CENTRAL STORE</div>
   <div className="sidebar-data-status"><DataSourceBadge/></div>
   <nav className="screen-menu" aria-label="Central store screens"><AntMenu mode="inline" openKeys={openKeys} onOpenChange={keys=>setOpenKeys(keys.slice(-1))} selectedKeys={[isMasterView(view)?masterMenuKey(view):isReportView(view)?reportMenuKey(view):isPurchaseView(view)?purchaseMenuKey(view):isTxView(view)?txMenuKey(view):['indent-edit','indent-details','indent-delete'].includes(view)?'indents':view]} onClick={({key})=>onMenu(String(key))} items={menuItems}/></nav>
   <div className="sidebar-bottom"><div className="doctor-profile"><div className="avatar purple">{initials}</div><div><strong>{userName}</strong><span>Central Store</span></div><ShieldCheck size={15}/></div></div>
  </aside>
  <div className="main-shell">
   <header className="topbar"><div className="topbar-left"><Button className="icon-button" aria-label="Toggle navigation" title="Toggle navigation" onClick={()=>setSidebar(!sidebar)}><Menu size={20}/></Button><TopbarGreeting title="Central Store"/></div>
    <div className="topbar-right"><LiveClock/><span className="top-divider"/><Button className="notification-button" aria-label={`Notifications, ${unread} unread`} onClick={()=>go({view:'notifications'})}><Bell size={19}/>{unread>0&&<i>{unread}</i>}</Button>
    </div>
   </header>
   <main>
    <div className="page-heading"><div>{view!=='dashboard'&&<div className="eyebrow">{isReportView(view)?'CENTRAL STORE / STORE REPORTS':isMasterView(view)?'CENTRAL STORE / MASTER MANAGEMENT':'CENTRAL STORE & PROCUREMENT'}</div>}<h1 tabIndex={-1} ref={headingRef}>{title}</h1><p>{view==='dashboard'?'Dashboard · '+description:subtitle}</p></div>{isPurchaseView(view)&&purchaseAction(view,go,{target:nav,store:purchase})}{isTxView(view)&&txAction(view,go)}{isReportView(view)&&reportAction(view,nav,go)}{isMasterView(view)&&masterAction(view,go)}{view==='indents'&&<AntButton type="primary" icon={<PlusOutlined aria-hidden="true"/>} onClick={()=>go({view:'indent-create'})}>Create Indent</AntButton>}</div>
    {loadState==='loading'?<div className="cs-loading"><Spin/><p>Loading central store records…</p></div>:loadState==='failed'?<Alert type="error" showIcon title="Central store records could not be loaded" description={loadError} action={<AntButton onClick={loadServer}>Retry</AntButton>}/>:body()}
    <footer className="app-footer"><span><ShieldCheck size={12}/>Dr. Prem’s · HMS workspace</span><span>Interactive frontend preview · Illustrative store records</span></footer>
   </main>
  </div>
  <Modal open={passwordOpen} footer={null} onCancel={()=>setPasswordOpen(false)} destroyOnHidden><PasswordReset email={userEmail} onBack={()=>setPasswordOpen(false)}/></Modal>
  <Modal title="Logout of this workspace?" open={logoutOpen} onCancel={()=>setLogoutOpen(false)} onOk={()=>{setLogoutOpen(false);void onLogout()}} okText="Logout" cancelText="Cancel"><p>Sign out of the central store workspace.</p></Modal>
 </div>
}
