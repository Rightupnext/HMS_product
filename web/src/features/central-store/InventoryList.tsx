import {useState} from 'react';
import {Button,Card,Dropdown,Empty,Input,Select,Space,Table,Tag} from 'antd';
import {EllipsisOutlined,SearchOutlined} from '@ant-design/icons';
import {expiryStatus,fmtDate,held,saleable,stockStatus,storeCategories,storeItems,storeLocations,type StoreItem} from './storeData';
import type {StoreNav} from './CentralStoreWorkspace';

export type InventoryFilter='all'|'low'|'out'|'near'|'expired';
const filters:[InventoryFilter,string][]=[['all','All Items'],['low','Low Stock'],['out','Out of Stock'],['near','Near Expiry'],['expired','Expired']];
export const statusColor={'In Stock':'green','Low Stock':'gold','Out of Stock':'red'} as const;

export default function InventoryList({go,initialFilter='all',initialLocation}:{go:StoreNav;initialFilter?:InventoryFilter;initialLocation?:string}){
 const locationOptions=[...new Set([...storeLocations,...(initialLocation?[initialLocation]:[])])];
 const [query,setQuery]=useState(''),[category,setCategory]=useState('All categories'),[location,setLocation]=useState(initialLocation??storeLocations[0]),[filter,setFilter]=useState<InventoryFilter>(initialFilter);
 const match=(item:StoreItem)=>{const e=expiryStatus(item).kind;return filter==='all'||(filter==='low'&&stockStatus(item)==='Low Stock')||(filter==='out'&&stockStatus(item)==='Out of Stock')||(filter==='near'&&e==='near')||(filter==='expired'&&e==='expired')};
 const rows=storeItems.filter(i=>(i.name+' '+i.id).toLowerCase().includes(query.trim().toLowerCase())&&(category==='All categories'||i.category===category)&&i.location===location&&match(i));
 const columns=[
  {title:'Item Code',dataIndex:'id'},
  {title:'Item Name',dataIndex:'name',render:(v:string)=><strong>{v}</strong>},
  {title:'Category',dataIndex:'category'},
  {title:'Available Quantity',render:(_:unknown,i:StoreItem)=>held(i)>0?<span className="cs-cell-stack"><span>{saleable(i)} saleable</span><small>{held(i)} held</small></span>:saleable(i)},
  {title:'Unit',dataIndex:'unit'},
  {title:'Minimum Stock Level',dataIndex:'minimum'},
  {title:'Reorder Level',dataIndex:'reorder'},
  {title:'Expiry Status',render:(_:unknown,i:StoreItem)=>{const e=expiryStatus(i);return e.date?<span className="cs-cell-stack"><span>{e.label}</span><small>{fmtDate(e.date)}</small></span>:e.label}},
  {title:'Stock Status',render:(_:unknown,i:StoreItem)=><Tag color={statusColor[stockStatus(i)]}>{stockStatus(i)}</Tag>},
  {title:'Actions',align:'center' as const,render:(_:unknown,i:StoreItem)=><Dropdown trigger={['click']} placement="bottomRight" menu={{items:[{key:'item',label:'View Item Details'},{key:'movement',label:'View Stock Movement History'},...(stockStatus(i)!=='In Stock'?[{key:'pr',label:'Create Purchase Request'}]:[])],onClick:({key})=>go(key==='item'?{view:'item',itemId:i.id}:key==='movement'?{view:'movement',itemId:i.id}:{view:'pr-create',itemIds:[i.id]})}}><Button type="text" className="cs-more" aria-label={`Actions for ${i.name}`} icon={<EllipsisOutlined rotate={90} aria-hidden="true"/>}/></Dropdown>}
 ];
 return <Card className="cs-card">
  <p className="cs-caption">Illustrative store records · Quantities shown in the listed unit · Not live inventory.</p>
  <div className="cs-filter-grid">
   <div className="cs-field cs-field-wide"><label htmlFor="cs-item-search">Item name / code</label><Input id="cs-item-search" allowClear prefix={<SearchOutlined aria-hidden="true"/>} placeholder="Search item name or code" value={query} onChange={e=>setQuery(e.target.value)}/></div>
   <div className="cs-field"><label htmlFor="cs-category">Category</label><Select showSearch optionFilterProp="label" id="cs-category" value={category} onChange={setCategory} options={['All categories',...storeCategories].map(value=>({value,label:value}))}/></div>
   <div className="cs-field"><label htmlFor="cs-location">Store Location</label><Select showSearch optionFilterProp="label" id="cs-location" value={location} onChange={setLocation} options={locationOptions.map(value=>({value,label:value}))}/></div>
  </div>
  <Space wrap className="cs-chip-row">{filters.map(([key,label])=><Button key={key} type={filter===key?'primary':'default'} aria-pressed={filter===key} onClick={()=>setFilter(key)}>{label}</Button>)}<Button disabled={filter!=='low'||!rows.length} onClick={()=>go({view:'pr-create',itemIds:rows.map(r=>r.id)})}>Create Purchase Request</Button></Space>
  <Table className="cs-table" rowKey="id" dataSource={rows} columns={columns} pagination={false} scroll={{x:1100}} locale={{emptyText:<Empty description="No items match the selected search and filters."/>}} onRow={i=>({onDoubleClick:()=>go({view:'item',itemId:i.id})})}/>
  <div className="cs-table-footer"><span>Showing {rows.length} illustrative records · Page 1 of 1</span><Space><Button disabled>Previous</Button><Button disabled>Next</Button></Space></div>
  <div className="cs-notes"><p>Low Stock enables Create Purchase Request → Purchase Management / Purchase Requests. Filters stay within this list.</p><p>Available stock excludes expired or blocked batches. Low Stock uses configured levels; zero saleable stock is Out of Stock.</p></div>
 </Card>
}
