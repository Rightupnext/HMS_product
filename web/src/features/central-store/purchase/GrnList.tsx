import {useState} from 'react';
import {Card,DatePicker,Empty,Input,Select,Table,Tag} from 'antd';
import {SearchOutlined} from '@ant-design/icons';
import dayjs,{type Dayjs} from 'dayjs';
import {fmtDate} from '../storeData';
import {receivingStores,vendors} from './purchaseData';
import {ListFooter,inRange} from './purchaseUi';
import {MoreActions} from '../transactions/txUi';
import {grnColor,grnStatuses,grnTypes,inspected,sumBy,type Grn,type GrnStatus,type GrnType} from './grnData';
import type {PurchaseStore} from './usePurchaseStore';
import type {StoreNav} from '../CentralStoreWorkspace';

type Range=[Dayjs,Dayjs]|null;

export default function GrnList({store,go}:{store:PurchaseStore;go:StoreNav}){
 const [query,setQuery]=useState(''),[type,setType]=useState<GrnType|'All'>('All'),[range,setRange]=useState<Range>([dayjs('2026-10-01'),dayjs('2026-10-28')]),[status,setStatus]=useState<GrnStatus|'All'>('All'),[vendor,setVendor]=useState('All vendors'),[receiving,setReceiving]=useState('All stores');
 const rows=store.grns.filter(g=>(`${g.id} ${g.poId??''} ${g.vendor} ${g.invoiceNo}`).toLowerCase().includes(query.trim().toLowerCase())&&(type==='All'||g.type===type)&&inRange(g.at.slice(0,10),range)&&(status==='All'||g.status===status)&&(vendor==='All vendors'||g.vendor===vendor)&&(receiving==='All stores'||g.store===receiving)).sort((a,b)=>b.id.localeCompare(a.id));
 const accepted=(g:Grn)=>g.status==='Posted'?sumBy(g.lines,'accepted'):g.lines.every(inspected)&&g.status!=='Draft'&&g.status!=='Submitted'?<span className="cs-cell-stack"><span>{sumBy(g.lines,'accepted')}</span><small>Proposed</small></span>:'Pending verification';
 const actions=(g:Grn)=>[
  {key:'view',label:'View Details',onClick:()=>go({view:'grn-details',grnId:g.id})},
  ...(g.status==='Draft'||g.status==='Submitted'?[{key:'edit',label:g.status==='Draft'?'Edit Draft':'Edit Receipt',onClick:()=>go({view:'grn-edit',grnId:g.id})}]:[]),
  ...(g.status==='Submitted'||g.status==='Under Verification'?[{key:'verify',label:'Continue Verification',onClick:()=>go({view:'grn-details',grnId:g.id})}]:[]),
  ...(g.status==='Pending Approval'?[{key:'post',label:'Confirm GRN Posting',onClick:()=>go({view:'grn-post',grnId:g.id})}]:[]),
  {key:'preview',label:g.status==='Posted'?'Print GRN':'Preview GRN',onClick:()=>go({view:'grn-preview',grnId:g.id})},
  ...(g.poId?[{key:'po',label:'View PO',onClick:()=>go({view:'po-details',poId:g.poId})}]:[])
 ];
 return <Card className="cs-card">
  <div className="cs-filter-grid cs-filter-3">
   <div className="cs-field"><label htmlFor="cs-grn-search">Search</label><Input id="cs-grn-search" allowClear prefix={<SearchOutlined aria-hidden="true"/>} placeholder="GRN, PO, vendor or supplier invoice number" value={query} onChange={e=>setQuery(e.target.value)}/></div>
   <div className="cs-field"><label htmlFor="cs-grn-type">Receipt Type</label><Select showSearch optionFilterProp="label" id="cs-grn-type" value={type} onChange={setType} options={[{value:'All',label:'All receipt types'},...grnTypes.map(value=>({value,label:value==='Against PO'?'GRN Against PO':value}))]}/></div>
   <div className="cs-field"><label htmlFor="cs-grn-range">Date Range</label><DatePicker.RangePicker inputReadOnly placement="bottomLeft" id={{start:'cs-grn-range'}} format="DD MMM YYYY" value={range} onChange={v=>setRange(v&&v[0]&&v[1]?[v[0],v[1]]:null)}/></div>
  </div>
  <div className="cs-filter-grid cs-filter-3 cs-no-top">
   <div className="cs-field"><label htmlFor="cs-grn-status">GRN Status</label><Select showSearch optionFilterProp="label" id="cs-grn-status" value={status} onChange={setStatus} options={[{value:'All',label:'All configured statuses'},...grnStatuses.map(value=>({value,label:value}))]}/></div>
   <div className="cs-field"><label htmlFor="cs-grn-vendor">Vendor</label><Select showSearch optionFilterProp="label" id="cs-grn-vendor" value={vendor} onChange={setVendor} options={['All vendors',...vendors].map(value=>({value,label:value}))}/></div>
   <div className="cs-field"><label htmlFor="cs-grn-store">Store</label><Select showSearch optionFilterProp="label" id="cs-grn-store" value={receiving} onChange={setReceiving} options={['All stores',...receivingStores].map(value=>({value,label:value}))}/></div>
  </div>
  <p className="cs-caption cs-list-caption">Illustrative receipts · Draft, submitted and verification quantities do not update stock until posting.</p>
  <p className="cs-caption cs-list-caption">Workflow states: {grnStatuses.join(', ')}.</p>
  <Table className="cs-table" rowKey="id" dataSource={rows} pagination={false} scroll={{x:1320}} locale={{emptyText:<Empty description="No goods receipts match the selected filters."/>}} columns={[
   {title:'GRN Number',dataIndex:'id',render:(v:string)=><strong>{v}</strong>},
   {title:'Receipt Type',render:(_:unknown,g:Grn)=>g.type==='Against PO'?'GRN Against PO':'Direct GRN'},
   {title:'GRN Date',render:(_:unknown,g:Grn)=>fmtDate(g.at)},
   {title:'PO Number',render:(_:unknown,g:Grn)=>g.poId??'—'},
   {title:'Vendor',dataIndex:'vendor'},
   {title:'Supplier Invoice',render:(_:unknown,g:Grn)=>g.invoiceNo||'Not provided'},
   {title:'Items',render:(_:unknown,g:Grn)=>new Set(g.lines.map(l=>l.itemId)).size},
   {title:'Delivered',render:(_:unknown,g:Grn)=>sumBy(g.lines,'delivered')},
   {title:'Accepted',render:(_:unknown,g:Grn)=>accepted(g)},
   {title:'Received By',dataIndex:'receivedBy'},
   {title:'Status',render:(_:unknown,g:Grn)=><Tag color={grnColor[g.status]}>{g.status}</Tag>},
   {title:'Actions',align:'center' as const,render:(_:unknown,g:Grn)=><MoreActions label={g.id} actions={actions(g)}/>}
  ]}/>
  <ListFooter count={rows.length} label="illustrative receipts"/>
  <div className="cs-notes"><p>⋮ Actions: View Details, Continue Verification, Preview GRN and View PO. Only posted GRNs add accepted quantities to usable stock.</p></div>
 </Card>
}
