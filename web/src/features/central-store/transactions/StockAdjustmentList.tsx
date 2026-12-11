import {useState} from 'react';
import {App,Card,DatePicker,Empty,Input,Select,Table,Tag} from 'antd';
import {SearchOutlined} from '@ant-design/icons';
import dayjs,{type Dayjs} from 'dayjs';
import {fmtDate} from '../storeData';
import {ListFooter,inRange} from '../purchase/purchaseUi';
import {adjColor,adjReasons,adjStatuses,adjType,difference,itemOf,signed,statusLabel,type AdjReason,type AdjStatus,type Adjustment} from './adjData';
import {MoreActions,hospitalCaption} from './txUi';
import type {AdjustmentStore} from './useAdjustmentStore';
import type {StoreNav} from '../CentralStoreWorkspace';

type Range=[Dayjs,Dayjs]|null;

export default function StockAdjustmentList({store,go}:{store:AdjustmentStore;go:StoreNav}){
 const {modal}=App.useApp();
 const [query,setQuery]=useState(''),[range,setRange]=useState<Range>([dayjs('2026-10-01'),dayjs('2026-10-28')]),[type,setType]=useState('All types'),[reason,setReason]=useState<AdjReason|'All'>('All'),[status,setStatus]=useState<AdjStatus|'All'>('All');
 const rows=store.adjustments.filter(a=>(`${a.id} ${itemOf(a.itemId)?.name}`).toLowerCase().includes(query.trim().toLowerCase())&&inRange(a.date,range)&&(type==='All types'||adjType(a)===type)&&(reason==='All'||a.reason===reason)&&(status==='All'||a.status===status)).sort((a,b)=>b.id.localeCompare(a.id));
 const submit=(a:Adjustment)=>modal.confirm({title:`Submit ${a.id} for approval?`,content:'Submission does not change inventory. An independent reviewer approves before posting.',okText:'Submit for Approval',onOk:()=>store.submitAdjustment(a.id)});
 return <Card className="cs-card">
  <p className="cs-caption cs-list-caption">{hospitalCaption}</p>
  <div className="cs-filter-grid cs-filter-3">
   <div className="cs-field"><label htmlFor="cs-adj-search">Search</label><Input id="cs-adj-search" allowClear prefix={<SearchOutlined aria-hidden="true"/>} placeholder="Adjustment ID or Item Name" value={query} onChange={e=>setQuery(e.target.value)}/></div>
   <div className="cs-field"><label htmlFor="cs-adj-range">Date Range</label><DatePicker.RangePicker inputReadOnly placement="bottomLeft" id={{start:'cs-adj-range'}} format="DD MMM YYYY" value={range} onChange={v=>setRange(v&&v[0]&&v[1]?[v[0],v[1]]:null)}/></div>
   <div className="cs-field"><label htmlFor="cs-adj-type">Adjustment Type</label><Select showSearch optionFilterProp="label" id="cs-adj-type" value={type} onChange={setType} options={['All types','Increase','Decrease'].map(value=>({value,label:value}))}/></div>
  </div>
  <div className="cs-filter-grid cs-form-grid-2 cs-no-top">
   <div className="cs-field"><label htmlFor="cs-adj-reason">Reason</label><Select showSearch optionFilterProp="label" id="cs-adj-reason" value={reason} onChange={setReason} options={[{value:'All',label:'All reasons'},...adjReasons.map(value=>({value,label:value}))]}/></div>
   <div className="cs-field"><label htmlFor="cs-adj-status">Status</label><Select showSearch optionFilterProp="label" id="cs-adj-status" value={status} onChange={setStatus} options={[{value:'All',label:'All statuses'},...adjStatuses.map(value=>({value,label:value}))]}/></div>
  </div>
  <p className="cs-caption cs-list-caption">Statuses: {adjStatuses.join(' · ')}. Approved entries show whether posting is complete.</p>
  <Table className="cs-table" rowKey="id" dataSource={rows} pagination={false} scroll={{x:1240}} locale={{emptyText:<Empty description="No stock adjustments match the selected filters."/>}} columns={[
   {title:'Adjustment ID',dataIndex:'id',render:(v:string)=><strong>{v}</strong>},
   {title:'Adjustment Date',render:(_:unknown,a:Adjustment)=>fmtDate(a.date)},
   {title:'Item Name',render:(_:unknown,a:Adjustment)=>itemOf(a.itemId)?.name},
   {title:'Item Code',dataIndex:'itemId'},
   {title:'System Stock',dataIndex:'systemStock'},
   {title:'Physical Count',dataIndex:'physical'},
   {title:'Difference',render:(_:unknown,a:Adjustment)=>signed(difference(a))},
   {title:'Adjustment Type',render:(_:unknown,a:Adjustment)=>adjType(a)},
   {title:'Reason',width:170,dataIndex:'reason'},
   {title:'Requested By',dataIndex:'requestedBy'},
   {title:'Status',render:(_:unknown,a:Adjustment)=><Tag color={adjColor[a.status]}>{statusLabel(a)}</Tag>},
   {title:'Actions',align:'center' as const,render:(_:unknown,a:Adjustment)=><MoreActions label={a.id} actions={[{key:'view',label:'View Details',onClick:()=>go({view:'adjustment-details',adjustmentId:a.id})},...(a.status==='Draft'?[{key:'edit',label:'Edit Draft',onClick:()=>go({view:'adjustment-edit',adjustmentId:a.id})},{key:'submit',label:'Submit for Approval',onClick:()=>submit(a)}]:[]),...(a.status==='Pending Approval'?[{key:'review',label:'Review',onClick:()=>go({view:'adjustment-details',adjustmentId:a.id})}]:[])]}/>}
  ]}/>
  <ListFooter count={rows.length} label="illustrative records"/>
  <div className="cs-notes"><p>Quantities are shown in each item’s own unit. ⋮ View Details. Pending, draft and rejected adjustments have no stock effect.</p></div>
 </Card>
}
