import {useState} from 'react';
import {Card,Empty,Input,Select,Table} from 'antd';
import {SearchOutlined} from '@ant-design/icons';
import {storeCategories} from '../storeData';
import {indentDepartments} from '../indentData';
import {ListFooter} from '../purchase/purchaseUi';
import {deptRows,deptTransactions,fmtDateTime,itemOf,unitOf,type DeptRow} from './txData';
import {MoreActions,hospitalCaption} from './txUi';
import type {TransactionStore} from './useTransactionStore';
import type {StoreNav} from '../CentralStoreWorkspace';

const balanceFilters=['All recorded balances','With recorded balance','Zero balance'];

export default function DepartmentStockList({store,go}:{store:TransactionStore;go:StoreNav}){
 const [query,setQuery]=useState(''),[department,setDepartment]=useState('All departments'),[category,setCategory]=useState('All categories'),[balance,setBalance]=useState(balanceFilters[0]);
 const rows=deptRows(deptTransactions(store.issues,store.returns)).filter(r=>{const item=itemOf(r.itemId);return (`${r.department} ${item?.name} ${r.itemId}`).toLowerCase().includes(query.trim().toLowerCase())&&(department==='All departments'||r.department===department)&&(category==='All categories'||item?.category===category)&&(balance===balanceFilters[0]||(balance===balanceFilters[1]?r.balance>0:r.balance===0))}).sort((a,b)=>a.department.localeCompare(b.department)||a.itemId.localeCompare(b.itemId));
 return <Card className="cs-card">
  <p className="cs-caption cs-list-caption">{hospitalCaption}</p>
  <div className="cs-filter-grid cs-indent-filters">
   <div className="cs-field"><label htmlFor="cs-ds-search">Search</label><Input id="cs-ds-search" allowClear prefix={<SearchOutlined aria-hidden="true"/>} placeholder="Department, Item Name or Item Code" value={query} onChange={e=>setQuery(e.target.value)}/></div>
   <div className="cs-field"><label htmlFor="cs-ds-dept">Department</label><Select showSearch optionFilterProp="label" id="cs-ds-dept" value={department} onChange={setDepartment} options={['All departments',...indentDepartments].map(value=>({value,label:value}))}/></div>
   <div className="cs-field"><label htmlFor="cs-ds-cat">Item Category</label><Select showSearch optionFilterProp="label" id="cs-ds-cat" value={category} onChange={setCategory} options={['All categories',...storeCategories].map(value=>({value,label:value}))}/></div>
   <div className="cs-field"><label htmlFor="cs-ds-bal">Stock Status</label><Select showSearch optionFilterProp="label" id="cs-ds-bal" value={balance} onChange={setBalance} options={balanceFilters.map(value=>({value,label:value}))}/></div>
  </div>
  <p className="cs-caption cs-list-caption">Recorded issue balance; not a verified physical stock count. Department consumption is not available in this design.</p>
  <Table className="cs-table" rowKey="key" dataSource={rows} pagination={false} scroll={{x:1080}} locale={{emptyText:<Empty description="No recorded department balances match the selected filters."/>}} columns={[
   {title:'Department',dataIndex:'department'},
   {title:'Item Name',render:(_:unknown,r:DeptRow)=><strong>{itemOf(r.itemId)?.name}</strong>},
   {title:'Item Code',dataIndex:'itemId'},
   {title:'Category',render:(_:unknown,r:DeptRow)=>itemOf(r.itemId)?.category},
   {title:'Quantity Received',dataIndex:'received'},
   {title:'Quantity Returned',dataIndex:'returned'},
   {title:'Recorded Department Balance',dataIndex:'balance'},
   {title:'Unit',render:(_:unknown,r:DeptRow)=>unitOf(r.itemId)},
   {title:'Last Updated',render:(_:unknown,r:DeptRow)=>fmtDateTime(r.last)},
   {title:'Actions',align:'center' as const,render:(_:unknown,r:DeptRow)=><MoreActions label={`${r.department} ${r.itemId}`} actions={[{key:'view',label:'View Details',onClick:()=>go({view:'dept-stock-details',department:r.department,itemId:r.itemId})}]}/>}
  ]}/>
  <ListFooter count={rows.length} label="illustrative records"/>
  <div className="cs-notes"><p>⋮ Actions: View Details. Returns are counted only after confirmed acceptance; drafts and pending inspections are excluded.</p></div>
 </Card>
}
