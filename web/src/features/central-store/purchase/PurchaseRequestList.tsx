import {useState} from 'react';
import {App,Card,DatePicker,Empty,Input,Select,Space,Table,Tag} from 'antd';
import {SearchOutlined} from '@ant-design/icons';
import dayjs,{type Dayjs} from 'dayjs';
import {fmtDate} from '../storeData';
import {itemOf,prColor,prStatuses,type PrStatus,type PurchaseRequest} from './purchaseData';
import {ListFooter,StatusChips,inRange,linkBtn} from './purchaseUi';
import type {PurchaseStore} from './usePurchaseStore';
import type {StoreNav} from '../CentralStoreWorkspace';

type Range=[Dayjs,Dayjs]|null;

export default function PurchaseRequestList({store,go}:{store:PurchaseStore;go:StoreNav}){
 const {modal}=App.useApp();
 const [query,setQuery]=useState(''),[range,setRange]=useState<Range>([dayjs('2026-10-25'),dayjs('2026-10-28')]),[staff,setStaff]=useState('All staff'),[status,setStatus]=useState<PrStatus|'All'>('All');
 const staffList=[...new Set(store.prs.map(p=>p.requestedBy))];
 const rows=store.prs.filter(p=>(p.id+' '+p.items.map(l=>itemOf(l.itemId)?.name).join(' ')).toLowerCase().includes(query.trim().toLowerCase())&&inRange(p.date,range)&&(staff==='All staff'||p.requestedBy===staff)&&(status==='All'||p.status===status)).sort((a,b)=>b.id.localeCompare(a.id));
 const submit=(p:PurchaseRequest)=>{if(!p.items.length||p.items.some(l=>!l.requested)){go({view:'pr-edit',prId:p.id});return}modal.confirm({title:`Submit ${p.id}?`,content:'Submitted requests are read-only for requesters. Stock is unchanged.',okText:'Submit Request',onOk:()=>store.submitPr(p.id)})};
 const remove=(p:PurchaseRequest)=>modal.confirm({title:'Delete draft purchase request?',content:`${p.id} · ${p.items.length} requested ${p.items.length===1?'item':'items'}. Deleting this draft does not change inventory.`,okText:'Delete Draft',okButtonProps:{danger:true},cancelText:'Keep Draft',onOk:()=>store.deletePr(p.id)});
 return <Card className="cs-card">
  <p className="cs-caption">Illustrative procurement records · Currency and estimated costs are demonstration values.</p>
  <div className="cs-filter-grid cs-filter-3">
   <div className="cs-field"><label htmlFor="cs-pr-search">Request ID / Item Name</label><Input id="cs-pr-search" allowClear prefix={<SearchOutlined aria-hidden="true"/>} placeholder="Search request or item" value={query} onChange={e=>setQuery(e.target.value)}/></div>
   <div className="cs-field"><label htmlFor="cs-pr-range">Date Range</label><DatePicker.RangePicker inputReadOnly placement="bottomLeft" id={{start:'cs-pr-range'}} format="DD MMM YYYY" value={range} onChange={v=>setRange(v&&v[0]&&v[1]?[v[0],v[1]]:null)}/></div>
   <div className="cs-field"><label htmlFor="cs-pr-staff">Requested By</label><Select showSearch optionFilterProp="label" id="cs-pr-staff" value={staff} onChange={setStaff} options={['All staff',...staffList].map(value=>({value,label:value}))}/></div>
  </div>
  <StatusChips all="All Requests" value={status} options={prStatuses} onChange={setStatus}/>
  <Table className="cs-table" rowKey="id" dataSource={rows} pagination={false} scroll={{x:1080}} locale={{emptyText:<Empty description="No purchase requests match the selected search and filters."/>}} columns={[
   {title:'Request ID',dataIndex:'id',render:(v:string)=><strong>{v}</strong>},
   {title:'Request Date',render:(_:unknown,p:PurchaseRequest)=>fmtDate(p.date)},
   {title:'Item Count',render:(_:unknown,p:PurchaseRequest)=>p.items.length},
   {title:'Requested By',dataIndex:'requestedBy'},
   {title:'Priority',dataIndex:'priority'},
   {title:'Required By Date',render:(_:unknown,p:PurchaseRequest)=>fmtDate(p.requiredBy)},
   {title:'Status',render:(_:unknown,p:PurchaseRequest)=><Tag color={prColor[p.status]}>{p.status}</Tag>},
   {title:'Actions',width:240,render:(_:unknown,p:PurchaseRequest)=><Space size={0} wrap className="cs-link-actions">{linkBtn('View Details',()=>go({view:'pr-details',prId:p.id}))}{p.status==='Draft'&&[linkBtn('Edit Draft',()=>go({view:'pr-edit',prId:p.id})),linkBtn('Submit',()=>submit(p)),linkBtn('Delete Draft',()=>remove(p),true)]}</Space>}
  ]}/>
  <ListFooter count={rows.length} label="illustrative records"/>
  <div className="cs-notes"><p>Draft actions require permission. Converted requests retain the linked PO; do not create the same order twice.</p></div>
 </Card>
}
