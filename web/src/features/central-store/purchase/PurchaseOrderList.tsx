import {useState} from 'react';
import {Alert,Card,DatePicker,Empty,Input,Select,Space,Table,Tag} from 'antd';
import {SearchOutlined} from '@ant-design/icons';
import dayjs,{type Dayjs} from 'dayjs';
import {fmtDate} from '../storeData';
import {money,poColor,poStatuses,poTotals,vendors,type PoStatus,type PurchaseOrder} from './purchaseData';
import {poDisplayStatus,receivablePo} from './grnData';
import {ListFooter,StatusChips,inRange,linkBtn} from './purchaseUi';
import type {PurchaseStore} from './usePurchaseStore';
import type {StoreNav} from '../CentralStoreWorkspace';

type Range=[Dayjs,Dayjs]|null;

export default function PurchaseOrderList({store,go,initialVendor}:{store:PurchaseStore;go:StoreNav;initialVendor?:string}){
 const [query,setQuery]=useState(''),[range,setRange]=useState<Range>([dayjs('2026-10-25'),dayjs('2026-10-28')]),[vendor,setVendor]=useState(initialVendor??'All vendors'),[status,setStatus]=useState<PoStatus|'All'>('All');
 const shown=(po:PurchaseOrder)=>poDisplayStatus(po,store.grns);
 const rows=store.pos.filter(p=>(p.id+' '+p.vendor).toLowerCase().includes(query.trim().toLowerCase())&&inRange(p.date,range)&&(vendor==='All vendors'||p.vendor===vendor)&&(status==='All'||shown(p)===status)).sort((a,b)=>b.id.localeCompare(a.id));
 return <Card className="cs-card">
  <div className="cs-filter-grid cs-filter-3">
   <div className="cs-field"><label htmlFor="cs-po-search">PO Number / Vendor</label><Input id="cs-po-search" allowClear prefix={<SearchOutlined aria-hidden="true"/>} placeholder="Search purchase order or vendor" value={query} onChange={e=>setQuery(e.target.value)}/></div>
   <div className="cs-field"><label htmlFor="cs-po-range">Date Range</label><DatePicker.RangePicker inputReadOnly placement="bottomLeft" id={{start:'cs-po-range'}} format="DD MMM YYYY" value={range} onChange={v=>setRange(v&&v[0]&&v[1]?[v[0],v[1]]:null)}/></div>
   <div className="cs-field"><label htmlFor="cs-po-vendor">Vendor</label><Select showSearch optionFilterProp="label" id="cs-po-vendor" value={vendor} onChange={setVendor} options={['All vendors',...new Set([...vendors,...store.pos.map(p=>p.vendor)])].map(value=>({value,label:value}))}/></div>
  </div>
  <StatusChips all="All Purchase Orders" value={status} options={poStatuses} onChange={setStatus}/>
  <Alert className="cs-form-alert" type="info" showIcon title="Provisional table columns" description="The Purchase Order List table reference was not included in the shared designs. Columns below will be aligned to that reference once supplied."/>
  <Table className="cs-table" rowKey="id" dataSource={rows} pagination={false} scroll={{x:1140}} locale={{emptyText:<Empty description="No purchase orders match the selected search and filters."/>}} columns={[
   {title:'PO Number',dataIndex:'id',render:(v:string)=><strong>{v}</strong>},
   {title:'PO Date',render:(_:unknown,p:PurchaseOrder)=>fmtDate(p.date)},
   {title:'Vendor',dataIndex:'vendor'},
   {title:'Linked Request',render:(_:unknown,p:PurchaseOrder)=>p.linkedPr??'Manual PO'},
   {title:'Items Count',render:(_:unknown,p:PurchaseOrder)=>p.items.length},
   {title:'Order Total',render:(_:unknown,p:PurchaseOrder)=>money(poTotals(p.items).grand)},
   {title:'Expected Delivery',render:(_:unknown,p:PurchaseOrder)=>fmtDate(p.expected)},
   {title:'Status',render:(_:unknown,p:PurchaseOrder)=><Tag color={poColor[shown(p)]}>{shown(p)}</Tag>},
   {title:'Actions',width:220,render:(_:unknown,p:PurchaseOrder)=><Space size={0} wrap className="cs-link-actions">{linkBtn('View Details',()=>go({view:'po-details',poId:p.id}))}{p.status==='Draft'&&linkBtn('Edit Draft',()=>go({view:'po-edit',poId:p.id}))}{receivablePo(p,store.grns)&&linkBtn('Record Goods Receipt',()=>go({view:'grn-create',poId:p.id}))}</Space>}
  ]}/>
  <ListFooter count={rows.length} label="illustrative purchase orders"/>
  <div className="cs-notes"><p>Draft → Pending Approval → Approved → Sent to Vendor. Receipt status follows posted GRNs only.</p></div>
 </Card>
}
