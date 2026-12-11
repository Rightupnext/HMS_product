import MetricCard from '../../shared/ui/MetricCard';
import {Dropdown,Progress} from 'antd';
import {EllipsisOutlined,ExclamationCircleOutlined,FileAddOutlined,ShoppingCartOutlined,InboxOutlined,ExportOutlined} from '@ant-design/icons';
import {Button} from '../../shared/ui/controls';
import {ArrowRight} from '../../shared/ui/icons';
import {attentionItems,dashboardSummary,fmtDate,pad2,pendingTasks} from './storeData';
import type {StoreNav} from './CentralStoreWorkspace';
import '../dashboard/dashboard.css';

export default function StoreDashboard({go}:{go:StoreNav}){
 const s=dashboardSummary;
 const stats=[{value:s.totalItems,label:'Total stock items',target:()=>go({view:'inventory'})},{value:s.pendingIndents,label:'Pending indents',target:()=>go({view:'indents'})},{value:s.openPurchaseOrders,label:'Open purchase orders',target:()=>go({view:'purchase-orders'})},{value:s.pendingGrns,label:'Pending GRNs',target:()=>go({view:'grn'})}];
 const levels=[{label:'Normal stock',value:s.normal,color:'#1a6fb5',filter:'all' as const},{label:'Low stock',value:s.low,color:'#c58a2e',filter:'low' as const},{label:'Out of stock',value:s.out,color:'#c2414b',filter:'out' as const}];
 const quick=[{label:'New purchase request',icon:<FileAddOutlined aria-hidden="true"/>,view:'pr-create' as const},{label:'Create purchase order',icon:<ShoppingCartOutlined aria-hidden="true"/>,view:'po-create' as const},{label:'Receive stock (GRN)',icon:<InboxOutlined aria-hidden="true"/>,view:'grn-create' as const},{label:'Issue stock',icon:<ExportOutlined aria-hidden="true"/>,view:'issue-create' as const}];
 return <div className="fo-dashboard cs-dashboard">
  <div className="fo-stats">{stats.map(st=><MetricCard key={st.label} value={st.value} label={st.label} description="Inventory and procurement overview" onClick={st.target}/>)}</div>
  <section className="fo-panel fo-quick"><h2>Quick actions</h2><div className="fo-quick-grid">{quick.map(q=><Button key={q.label} className="fo-quick-button" onClick={()=>go({view:q.view})}>{q.icon}{q.label}</Button>)}</div></section>
  <section className="fo-panel"><h2>Inventory status</h2><div className="cs-levels">{levels.map(l=><Button key={l.label} className="cs-level" onClick={()=>go({view:'inventory',filter:l.filter})}><span className="cs-level-head"><span>{l.label}</span><strong>{pad2(l.value)}</strong></span><Progress percent={Math.round(l.value/s.totalItems*100)} showInfo={false} strokeColor={l.color} railColor="#e3ecf3" size="small" aria-label={`${l.label}: ${l.value} of ${s.totalItems} items`}/></Button>)}</div></section>
  <div className="fo-main">
   <section className="fo-panel fo-queue"><h2>Pending tasks</h2><div className="fo-table-wrap"><table className="fo-table"><thead><tr><th>Reference</th><th>Type</th><th>Department / Supplier</th><th>Date</th><th>Status</th><th className="fo-actions">Actions</th></tr></thead><tbody>{pendingTasks.map(t=><tr key={t.id}><td><span className="fo-name">{t.id}</span></td><td>{t.kind}</td><td>{t.source}</td><td>{fmtDate(t.date)}</td><td>{t.status}</td><td className="fo-actions"><Dropdown trigger={['click']} placement="bottomRight" menu={{items:[{key:'review',label:'Review'}],onClick:()=>go(t.id.startsWith('GRN')?{view:'grn-details',grnId:t.id}:{view:'indent-details',indentId:t.id})}}><Button className="fo-more" aria-label={`Actions for ${t.id}`}><EllipsisOutlined aria-hidden="true"/></Button></Dropdown></td></tr>)}</tbody></table></div></section>
   <section className="fo-panel fo-attention"><h2>Needs attention</h2><div className="fo-attention-list">{attentionItems.map(a=><Button key={a.itemId} className="fo-attention-item cs-attention-item" onClick={()=>go(a.batchId?{view:'batch',itemId:a.itemId,batchId:a.batchId}:{view:'item',itemId:a.itemId})}><ExclamationCircleOutlined aria-hidden="true"/><span className="cs-attention-text"><b>{a.title}</b><span>{a.detail}</span></span><span className="cs-attention-action">{a.action} <ArrowRight size={11}/></span></Button>)}</div></section>
  </div>
 </div>
}
