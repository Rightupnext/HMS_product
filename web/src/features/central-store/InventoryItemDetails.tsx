import {Button,Card,Descriptions,Empty,Space,Table,Tag} from 'antd';
import {ArrowLeftOutlined,HistoryOutlined} from '@ant-design/icons';
import {batchStatus,fmtDate,itemBatches,saleable,stockStatus,storeItems,type StoreBatch} from './storeData';
import {statusColor} from './InventoryList';
import type {StoreNav} from './CentralStoreWorkspace';

export const batchColor={'Active':'green','Near Expiry':'gold','Expired':'red','Depleted':'default'} as const;

export default function InventoryItemDetails({itemId,go}:{itemId:string;go:StoreNav}){
 const item=storeItems.find(i=>i.id===itemId);
 if(!item)return <Card className="cs-card"><Empty description="Item not found in the store records."/><Button onClick={()=>go({view:'inventory'})}>Back to Inventory List</Button></Card>;
 const unit=item.unit.toLowerCase(),batches=itemBatches(item.id);
 return <div className="cs-stack">
  <Space wrap><Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'inventory'})}>Back to Inventory List</Button></Space>
  <Card className="cs-card cs-info-card" title="Item and Stock Information">
   <Descriptions layout="vertical" column={{xs:1,md:2}} colon={false} items={[
    {key:'name',label:'Item Name / Item Code',children:`${item.name} / ${item.id}`},
    {key:'cat',label:'Category / Unit',children:`${item.category} / ${item.unit}`},
    {key:'qty',label:'Current Available Quantity',children:`${saleable(item)} ${unit}`},
    {key:'status',label:'Stock Status',children:<Tag color={statusColor[stockStatus(item)]}>{stockStatus(item)}</Tag>},
    {key:'min',label:'Minimum Stock Level',children:`${item.minimum} ${unit}`},
    {key:'reorder',label:'Reorder Level',children:`${item.reorder} ${unit}`},
    {key:'loc',label:'Store Location',children:item.location},
    {key:'batch',label:'Batch Tracking',children:item.batchTracked?'Enabled for this item':'Not enabled for this item'}
   ]}/>
  </Card>
  {item.batchTracked&&<Card className="cs-card" title="Batch Summary"><Table className="cs-table" rowKey="id" dataSource={batches} pagination={false} scroll={{x:760}} locale={{emptyText:'No batches recorded for this item.'}} columns={[
   {title:'Batch Number',dataIndex:'id',render:(v:string)=><strong>{v}</strong>},
   {title:'Received Qty',render:(_:unknown,b:StoreBatch)=>`${b.received} ${unit}`},
   {title:'Available Qty',render:(_:unknown,b:StoreBatch)=>`${b.available} ${unit}`},
   {title:'Expiry Date',render:(_:unknown,b:StoreBatch)=>fmtDate(b.expiry)},
   {title:'Batch Status',render:(_:unknown,b:StoreBatch)=><Tag color={batchColor[batchStatus(b)]}>{batchStatus(b)}</Tag>},
   {title:'Action',render:(_:unknown,b:StoreBatch)=><Button type="link" onClick={()=>go({view:'batch',itemId:item.id,batchId:b.id})}>View Batch Details</Button>}
  ]}/></Card>}
  <Space wrap><Button type="primary" icon={<HistoryOutlined aria-hidden="true"/>} onClick={()=>go({view:'movement',itemId:item.id})}>View Stock Movement History</Button></Space>
  <p className="cs-caption">Available quantity is calculated from eligible batches. Source receipt and issue records are read-only here.</p>
 </div>
}
