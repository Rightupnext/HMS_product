import {Button,Card,Descriptions,Empty,Space,Tag} from 'antd';
import {ArrowLeftOutlined} from '@ant-design/icons';
import {batchStatus,fmtDate,storeBatches,storeItems} from './storeData';
import {batchColor} from './InventoryItemDetails';
import type {StoreNav} from './CentralStoreWorkspace';

export default function BatchDetails({itemId,batchId,go}:{itemId:string;batchId:string;go:StoreNav}){
 const item=storeItems.find(i=>i.id===itemId),batch=storeBatches.find(b=>b.id===batchId&&b.itemId===itemId);
 if(!item||!batch)return <Card className="cs-card"><Empty description="Batch not found for this item."/><Button onClick={()=>go(item?{view:'item',itemId}:{view:'inventory'})}>Back to Item Details</Button></Card>;
 const unit=item.unit.toLowerCase();
 return <div className="cs-stack">
  <Space wrap><Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'item',itemId})}>Back to Item Details</Button></Space>
  <Card className="cs-card cs-info-card" title="Batch Information">
   <Descriptions layout="vertical" column={{xs:1,md:2}} colon={false} items={[
    {key:'batch',label:'Batch Number',children:batch.id},
    {key:'item',label:'Item Name / Code',children:`${item.name} / ${item.id}`},
    {key:'qty',label:'Received / Accepted Quantity',children:`${batch.received} ${unit} / ${batch.accepted} ${unit}`},
    {key:'avail',label:'Current Available Quantity',children:`${batch.available} ${unit}`},
    {key:'mfg',label:'Manufacturing Date',children:batch.manufactured?fmtDate(batch.manufactured):'Not recorded'},
    {key:'exp',label:'Expiry Date',children:fmtDate(batch.expiry)},
    {key:'sup',label:'Supplier',children:batch.supplier},
    {key:'grn',label:'GRN Reference',children:`${batch.grn} · Posted ${fmtDate(batch.grnPosted)}`},
    {key:'loc',label:'Store Location',children:batch.location},
    {key:'status',label:'Batch Status',children:<Tag color={batchColor[batchStatus(batch)]}>{batchStatus(batch)}</Tag>}
   ]}/>
  </Card>
  <div className="cs-notes"><p>Batch data is shown only for batch-tracked items. Statuses: Active, Near Expiry, Expired or Depleted.</p><p>Expired batches are excluded from normal stock issue. Posted GRN references and batch source information are read-only.</p></div>
 </div>
}
