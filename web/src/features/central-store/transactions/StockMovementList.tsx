import {useState} from 'react';
import {Card,DatePicker,Empty,Input,Select,Table} from 'antd';
import {SearchOutlined} from '@ant-design/icons';
import dayjs,{type Dayjs} from 'dayjs';
import {ledgerType,ledgerTypes,storeCategories,storeLocations,storeMovements,type LedgerType,type StockMovement} from '../storeData';
import {ListFooter,inRange} from '../purchase/purchaseUi';
import {fmtDateTime,itemOf,unitOf} from './txData';
import {MoreActions,hospitalCaption} from './txUi';
import type {StoreNav} from '../CentralStoreWorkspace';

type Range=[Dayjs,Dayjs]|null;
const signedTerm=(m:StockMovement)=>m.qtyIn?` + ${m.qtyIn}`:` − ${m.qtyOut}`;

export default function StockMovementList({go}:{go:StoreNav}){
 const [query,setQuery]=useState(''),[range,setRange]=useState<Range>([dayjs('2026-10-01'),dayjs('2026-10-28')]),[category,setCategory]=useState('All categories'),[type,setType]=useState<LedgerType|'All'>('All'),[location,setLocation]=useState(storeLocations[0]);
 const rows=storeMovements.filter(m=>{const item=itemOf(m.itemId);return (`${m.itemId} ${item?.name} ${m.no} ${m.reference}`).toLowerCase().includes(query.trim().toLowerCase())&&inRange(m.at.slice(0,10),range)&&(category==='All categories'||item?.category===category)&&(type==='All'||ledgerType(m)===type)&&(m.location??storeLocations[0])===location}).sort((a,b)=>b.at.localeCompare(a.at)||b.no.localeCompare(a.no));
 const items=[...new Set(rows.map(m=>m.itemId))],single=items.length===1?items[0]:undefined;
 const oldest=[...rows].reverse(),opening=oldest[0]?oldest[0].balance-oldest[0].qtyIn+oldest[0].qtyOut:0;
 return <Card className="cs-card">
  <p className="cs-caption cs-list-caption">{hospitalCaption}</p>
  <div className="cs-filter-grid cs-filter-3">
   <div className="cs-field"><label htmlFor="cs-mov-search">Search</label><Input id="cs-mov-search" allowClear prefix={<SearchOutlined aria-hidden="true"/>} placeholder="Item code, item name, movement or reference ID" value={query} onChange={e=>setQuery(e.target.value)}/></div>
   <div className="cs-field"><label htmlFor="cs-mov-range">Date Range</label><DatePicker.RangePicker inputReadOnly placement="bottomLeft" id={{start:'cs-mov-range'}} format="DD MMM YYYY" value={range} onChange={v=>setRange(v&&v[0]&&v[1]?[v[0],v[1]]:null)}/></div>
   <div className="cs-field"><label htmlFor="cs-mov-cat">Item Category</label><Select showSearch optionFilterProp="label" id="cs-mov-cat" value={category} onChange={setCategory} options={['All categories',...storeCategories].map(value=>({value,label:value}))}/></div>
  </div>
  <div className="cs-filter-grid cs-form-grid-2 cs-no-top">
   <div className="cs-field"><label htmlFor="cs-mov-type">Movement Type</label><Select showSearch optionFilterProp="label" id="cs-mov-type" value={type} onChange={setType} options={[{value:'All',label:'All posted movement types'},...ledgerTypes.map(value=>({value,label:value}))]}/></div>
   <div className="cs-field"><label htmlFor="cs-mov-loc">Store Location</label><Select showSearch optionFilterProp="label" id="cs-mov-loc" value={location} onChange={setLocation} options={storeLocations.map(value=>({value,label:value}))}/></div>
  </div>
  <p className="cs-caption cs-list-caption">Types: {ledgerTypes.join(' · ')}</p>
  <Table className="cs-table" rowKey="id" dataSource={rows} pagination={false} scroll={{x:1180}} locale={{emptyText:<Empty description="No posted movements match the selected filters."/>}} columns={[
   {title:'Transaction Date & Time',render:(_:unknown,m:StockMovement)=>fmtDateTime(m.at)},
   {title:'Movement ID',dataIndex:'no',render:(v:string)=><strong>{v}</strong>},
   {title:'Item Name',render:(_:unknown,m:StockMovement)=>itemOf(m.itemId)?.name},
   {title:'Item Code',dataIndex:'itemId'},
   {title:'Movement Type',render:(_:unknown,m:StockMovement)=>ledgerType(m)},
   {title:'Reference ID',dataIndex:'reference'},
   {title:'Qty In',dataIndex:'qtyIn'},
   {title:'Qty Out',dataIndex:'qtyOut'},
   {title:'Balance After',dataIndex:'balance'},
   {title:'Performed By',dataIndex:'by'},
   {title:'Actions',align:'center' as const,render:(_:unknown,m:StockMovement)=><MoreActions label={m.no} actions={[{key:'view',label:'View Details',onClick:()=>go({view:'movement-details',movementId:m.id})}]}/>}
  ]}/>
  <ListFooter count={rows.length} label="illustrative records"/>
  <div className="cs-notes">
   <p>{single?`Search is filtered to ${itemOf(single)?.name}; quantities are ${unitOf(single)}. Oldest-to-newest balance: ${opening}${oldest.map(signedTerm).join('')} = ${rows[0].balance} · ⋮ View Details.`:'Quantities are shown in each item’s own unit. Search an item to see its running balance · ⋮ View Details.'}</p>
   <p>The same source ledger is used by Inventory → Stock Movement History. Drafts, pending receipts, rejected and cancelled documents are excluded.</p>
  </div>
 </Card>
}
