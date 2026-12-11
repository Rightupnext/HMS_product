import {useState} from 'react';
import {Button,Card,DatePicker,Descriptions,Empty,Modal,Select,Space,Table} from 'antd';
import {ArrowLeftOutlined} from '@ant-design/icons';
import dayjs,{type Dayjs} from 'dayjs';
import {fmtDate,fmtTime,movementTypes,storeItems,storeMovements,type StockMovement} from './storeData';
import type {StoreNav} from './CentralStoreWorkspace';

type Range=[Dayjs,Dayjs]|null;
const defaultRange:Range=[dayjs('2026-10-24'),dayjs('2026-10-28')];
type Applied={range:Range;type:string};
const defaults:Applied={range:defaultRange,type:'All transaction types'};

export default function StockMovementHistory({itemId,go}:{itemId:string;go:StoreNav}){
 const item=storeItems.find(i=>i.id===itemId);
 const [draft,setDraft]=useState<Applied>(defaults),[applied,setApplied]=useState<Applied>(defaults),[open,setOpen]=useState<StockMovement|null>(null);
 if(!item)return <Card className="cs-card"><Empty description="Item not found in the store records."/><Button onClick={()=>go({view:'inventory'})}>Back to Inventory List</Button></Card>;
 const all=storeMovements.filter(m=>m.itemId===item.id);
 const sum=(type:StockMovement['type'],key:'qtyIn'|'qtyOut')=>all.filter(m=>m.type===type).reduce((n,m)=>n+m[key],0);
 const rows=all.filter(m=>(applied.type==='All transaction types'||m.type===applied.type)&&(!applied.range||(m.at.slice(0,10)>=applied.range[0].format('YYYY-MM-DD')&&m.at.slice(0,10)<=applied.range[1].format('YYYY-MM-DD'))));
 return <div className="cs-stack">
  <Space wrap><Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'item',itemId:item.id})}>Back to Item Details</Button><Button onClick={()=>go({view:'inventory'})}>Back to Inventory List</Button></Space>
  <Card className="cs-card">
   <div className="cs-filter-grid cs-movement-filters">
    <div className="cs-field cs-field-wide"><label htmlFor="cs-range">Date Range</label><DatePicker.RangePicker inputReadOnly placement="bottomLeft" id={{start:'cs-range'}} format="DD MMM YYYY" value={draft.range} onChange={v=>setDraft(d=>({...d,range:v&&v[0]&&v[1]?[v[0],v[1]]:null}))}/></div>
    <div className="cs-field cs-field-wide"><label htmlFor="cs-type">Transaction Type</label><Select showSearch optionFilterProp="label" id="cs-type" value={draft.type} onChange={type=>setDraft(d=>({...d,type}))} options={['All transaction types',...movementTypes].map(value=>({value,label:value}))}/></div>
    <Space className="cs-filter-actions"><Button type="primary" onClick={()=>setApplied(draft)}>Apply Filters</Button><Button onClick={()=>{setDraft(defaults);setApplied(defaults)}}>Reset</Button></Space>
   </div>
   <Table className="cs-table" rowKey="id" dataSource={rows} pagination={false} scroll={{x:980}} locale={{emptyText:<Empty description="No confirmed movements for the selected dates and type."/>}} columns={[
    {title:'Date and Time',render:(_:unknown,m:StockMovement)=><span className="cs-cell-stack"><span>{fmtDate(m.at)}</span><small>{fmtTime(m.at)} · Demo</small></span>},
    {title:'Transaction Type',dataIndex:'type'},
    {title:'Reference Number',dataIndex:'reference',render:(v:string)=><strong>{v}</strong>},
    {title:'Quantity In',dataIndex:'qtyIn'},
    {title:'Quantity Out',dataIndex:'qtyOut'},
    {title:'Balance',dataIndex:'balance'},
    {title:'Updated By',dataIndex:'by'},
    {title:'Action',render:(_:unknown,m:StockMovement)=><Button type="link" onClick={()=>setOpen(m)}>View Transaction</Button>}
   ]}/>
  </Card>
  <div className="cs-notes"><p>Confirmed entries only · Opening balance 0 + {sum('Stock Receipt (GRN)','qtyIn')} received − {sum('Stock Issue','qtyOut')} issued + {sum('Issue Return','qtyIn')} inspected and confirmed returns = {all.at(-1)?.balance??0} {item.unit.toLowerCase()}.</p><p>Transaction filter: Stock Receipt (GRN), Stock Issue, Issue Return, Stock Adjustment. No direct quantity editing.</p><p>View Transaction opens the existing source record. Adjustments post only after the required approval.</p></div>
  <Modal open={!!open} title={open?.reference} onCancel={()=>setOpen(null)} footer={<Button type="primary" onClick={()=>setOpen(null)}>Close</Button>}>
   {open&&<Descriptions column={1} size="small" bordered items={[
    {key:'t',label:'Transaction type',children:open.type},
    {key:'d',label:'Date and time',children:`${fmtDate(open.at)} · ${fmtTime(open.at)}`},
    {key:'i',label:'Item',children:`${item.name} / ${item.id}`},
    {key:'q',label:'Quantity in / out',children:`${open.qtyIn} / ${open.qtyOut} ${item.unit.toLowerCase()}`},
    {key:'b',label:'Balance after entry',children:`${open.balance} ${item.unit.toLowerCase()}`},
    {key:'s',label:'Source',children:open.source},
    {key:'r',label:'Remarks',children:open.remarks},
    {key:'u',label:'Updated by',children:open.by}
   ]}/>}
   <p className="cs-caption cs-modal-note">Source record is read-only. Corrections require an approved stock adjustment.</p>
  </Modal>
 </div>
}
