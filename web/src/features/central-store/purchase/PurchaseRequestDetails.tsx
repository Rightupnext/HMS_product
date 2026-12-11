import {App,Button,Card,Empty,Space,Table,Tag} from 'antd';
import {ArrowLeftOutlined,EditOutlined,ShoppingCartOutlined} from '@ant-design/icons';
import {fmtDate} from '../storeData';
import {itemOf,money,prColor,prCost,prTotal,type PrLine,type PurchaseRequest} from './purchaseData';
import {ActivityTable,InfoPanel} from './purchaseUi';
import type {PurchaseStore} from './usePurchaseStore';
import type {StoreNav} from '../CentralStoreWorkspace';

export default function PurchaseRequestDetails({pr,store,go}:{pr?:PurchaseRequest;store:PurchaseStore;go:StoreNav}){
 const {modal}=App.useApp();
 if(!pr)return <Card className="cs-card"><Empty description="Purchase request not found."/><Button onClick={()=>go({view:'purchase-requests'})}>Back to Purchase Requests</Button></Card>;
 const approved=['Approved','Converted to PO'].includes(pr.status),reviewable=pr.status==='Submitted'||pr.status==='Under Review',cost=prTotal(pr.items);
 const review=(approve:boolean)=>modal.confirm({title:`${approve?'Approve':'Reject'} ${pr.id}?`,content:approve?'All requested quantities are approved. Approval does not change inventory.':'The request is closed as Rejected. Stock is unchanged.',okText:approve?'Approve Request':'Reject Request',okButtonProps:{danger:!approve},onOk:()=>store.reviewPr(pr.id,approve)});
 return <div className="cs-stack">
  <Space wrap>
   <Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'purchase-requests'})}>Back to Purchase Requests</Button>
   {pr.status==='Approved'&&<Button type="primary" icon={<ShoppingCartOutlined aria-hidden="true"/>} onClick={()=>go({view:'po-create',prId:pr.id})}>Create Purchase Order</Button>}
   {pr.linkedPo&&<Button onClick={()=>go({view:'po-details',poId:pr.linkedPo})}>View {pr.linkedPo}</Button>}
   {pr.status==='Draft'&&<><Button icon={<EditOutlined aria-hidden="true"/>} onClick={()=>go({view:'pr-edit',prId:pr.id})}>Edit Draft</Button><Button type="primary" onClick={()=>store.submitPr(pr.id)}>Submit Request</Button></>}
   {reviewable&&<><Button type="primary" onClick={()=>review(true)}>Approve Request</Button><Button danger onClick={()=>review(false)}>Reject Request</Button></>}
  </Space>
  <InfoPanel title="Request Information" rows={[
   ['Requested / Required By',`${fmtDate(pr.date)} / ${fmtDate(pr.requiredBy)}`],
   ['Requested By / Priority',`${pr.requestedBy} · ${pr.priority}`],
   ['Request Source',pr.source],
   ['Remarks',pr.remarks||'Not recorded'],
   ['Review Status',pr.review??<Tag color={prColor[pr.status]}>{pr.status}</Tag>],
   ...(pr.linkedPo?[['Linked Purchase Order',pr.linkedPo] as [string,string]]:[])
  ]}/>
  <Card className="cs-card" title={approved?'Approved Request Items':'Requested Items'}>
   <Table className="cs-table" rowKey="itemId" dataSource={pr.items} pagination={false} scroll={{x:860}} columns={[
    {title:'Item / Code',render:(_:unknown,l:PrLine)=>`${itemOf(l.itemId)?.name??l.itemId} · ${l.itemId}`},
    {title:'Requested Qty',dataIndex:'requested'},
    {title:'Approved Qty',render:(_:unknown,l:PrLine)=>l.approved??'—'},
    {title:'Unit',render:(_:unknown,l:PrLine)=>itemOf(l.itemId)?.unit??'—'},
    {title:'Est. Unit Cost',render:(_:unknown,l:PrLine)=>l.unitCost==null?'Not available':`${money(l.unitCost)} · Demo`},
    {title:'Estimated Line Cost',render:(_:unknown,l:PrLine)=>{const c=prCost(l);return c==null?'Not available':money(c)}}
   ]}/>
   <p className="cs-caption cs-table-note">Estimated total: {money(cost.total)}{cost.unknown?' (some costs Not available)':''} · Cost estimates only. PO pricing is reviewed independently; approval does not change inventory.</p>
  </Card>
  <ActivityTable rows={pr.activity}/>
 </div>
}
