import {useState} from 'react';
import {Button,Card,DatePicker,Empty,Select,Space,Table} from 'antd';
import {ArrowLeftOutlined} from '@ant-design/icons';
import dayjs,{type Dayjs} from 'dayjs';
import {InfoPanel,inRange} from '../purchase/purchaseUi';
import {departmentInfo,deptRows,deptTransactions,fmtDateTime,itemOf,unitOf,type DeptRow,type DeptTxn} from './txData';
import {hospitalCaption} from './txUi';
import type {TransactionStore} from './useTransactionStore';
import type {StoreNav} from '../CentralStoreWorkspace';

type Range=[Dayjs,Dayjs]|null;

export default function DepartmentStockDetails({department,store,go}:{department?:string;store:TransactionStore;go:StoreNav}){
 const [range,setRange]=useState<Range>([dayjs('2026-10-01'),dayjs('2026-10-28')]),[itemId,setItemId]=useState('All');
 const all=deptTransactions(store.issues,store.returns).filter(t=>t.department===department);
 if(!department||!all.length)return <Card className="cs-card"><Empty description="No recorded issues or accepted returns for this department."/><Button onClick={()=>go({view:'dept-stock'})}>Back to Department-wise Stock</Button></Card>;
 const info=departmentInfo[department]??{name:department,code:'—'};
 const txns=all.filter(t=>inRange(t.at.slice(0,10),range)&&(itemId==='All'||t.itemId===itemId));
 const pending=store.returns.filter(r=>r.department===department&&r.status==='Pending Verification');
 const items=[...new Set(all.map(t=>t.itemId))];
 return <div className="cs-stack">
  <p className="cs-caption">{hospitalCaption}</p>
  <Space wrap><Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'dept-stock'})}>Back to Department-wise Stock</Button></Space>
  <InfoPanel title="Department" rows={[
   ['Department name / Code',`${info.name} / ${info.code}`],
   ['Balance basis','Confirmed issues less accepted returns. Department consumption data is unavailable.'],
   ['Pending return',pending.length?pending.map(r=>`${r.id}: ${r.lines.map(l=>`${l.qty} ${unitOf(l.itemId)} ${itemOf(l.itemId)?.name}`).join(' + ')} await verification`).join('; ')+'; not yet included in the accepted-return balance.':'No returns pending verification.']
  ]}/>
  <div className="cs-filter-grid cs-form-grid-2 cs-no-top">
   <div className="cs-field"><label htmlFor="cs-dsd-range">Date Range</label><DatePicker.RangePicker inputReadOnly placement="bottomLeft" id={{start:'cs-dsd-range'}} format="DD MMM YYYY" value={range} onChange={v=>setRange(v&&v[0]&&v[1]?[v[0],v[1]]:null)}/></div>
   <div className="cs-field"><label htmlFor="cs-dsd-item">Item</label><Select showSearch optionFilterProp="label" id="cs-dsd-item" value={itemId} onChange={setItemId} options={[{value:'All',label:`All ${department} items`},...items.map(id=>({value:id,label:`${itemOf(id)?.name} · ${id}`}))]}/></div>
  </div>
  <Card className="cs-card" title="Recorded Balances">
   <Table className="cs-table" rowKey="key" dataSource={deptRows(txns)} pagination={false} scroll={{x:820}} locale={{emptyText:'No transactions in the selected period.'}} columns={[
    {title:'Item / Code',render:(_:unknown,r:DeptRow)=><span className="cs-cell-stack"><span>{itemOf(r.itemId)?.name}</span><small>{r.itemId}</small></span>},
    {title:'Received from Store',dataIndex:'received'},
    {title:'Accepted Returns',dataIndex:'returned'},
    {title:'Current Recorded Balance',dataIndex:'balance'},
    {title:'Unit',render:(_:unknown,r:DeptRow)=>unitOf(r.itemId)},
    {title:'Last Transaction',render:(_:unknown,r:DeptRow)=>fmtDateTime(r.last)}
   ]}/>
  </Card>
  <Card className="cs-card" title="Transactions">
   <Table className="cs-table" rowKey="key" dataSource={[...txns].reverse()} pagination={false} scroll={{x:900}} locale={{emptyText:'No transactions in the selected period.'}} columns={[
    {title:'Date & Time',render:(_:unknown,t:DeptTxn)=>fmtDateTime(t.at)},
    {title:'Transaction / Reference',render:(_:unknown,t:DeptTxn)=><span className="cs-cell-stack"><span>{t.kind}</span><small>{t.reference}</small></span>},
    {title:'Item / Batch',render:(_:unknown,t:DeptTxn)=>`${t.itemId}${t.batch?' / '+t.batch:''}`},
    {title:'Received Qty',render:(_:unknown,t:DeptTxn)=>t.received?`${t.received} ${unitOf(t.itemId)}`:'—'},
    {title:'Accepted Return Qty',render:(_:unknown,t:DeptTxn)=>t.returned?`${t.returned} ${unitOf(t.itemId)}`:'—'},
    {title:'Status / Action',render:(_:unknown,t:DeptTxn)=><span>{t.status} · <Button type="link" size="small" className="cs-inline-link" onClick={()=>go(t.kind==='Stock Issue'?{view:'issue-details',issueId:t.reference}:{view:'return-details',returnId:t.reference})}>{t.kind==='Stock Issue'?'View Issue':'View Return'}</Button></span>}
   ]}/>
  </Card>
  <p className="cs-caption">Do not manually change these quantities. Pending or rejected returns remain separately traceable; open the source record for its custody and disposition.</p>
 </div>
}
