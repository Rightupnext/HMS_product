import {useState} from 'react';
import {Button,Card,Descriptions,Empty,Input,InputNumber,Modal,Space,Table,Tag} from 'antd';
import {ArrowLeftOutlined,EditOutlined,ExportOutlined} from '@ant-design/icons';
import {fmtDate,fmtTime} from './storeData';
import {itemOf,lineStatus,statusColor,type Indent,type IndentActivity,type IndentLine} from './indentData';
import type {StoreNav} from './CentralStoreWorkspace';

export default function IndentDetails({indent,go,onSubmit,onDecision}:{indent?:Indent;go:StoreNav;onSubmit:(id:string)=>void;onDecision:(id:string,approve:boolean,lines:{itemId:string;approved:number}[],reason:string)=>Promise<boolean>}){
 const [quantities,setQuantities]=useState<Record<string,number>>(()=>Object.fromEntries(indent?.items.map(l=>[l.itemId,l.approved??l.requested])??[]));const [reason,setReason]=useState('');
 const review=(approve:boolean)=>Modal.confirm({title:approve?'Approve this indent?':'Reject this indent?',content:approve?'Reviewed quantities become eligible for stock issue. Inventory is unchanged until issue confirmation.':reason,okText:approve?'Approve indent':'Reject indent',onOk:async()=>{if(!await onDecision(indent!.id,approve,indent!.items.map(l=>({itemId:l.itemId,approved:quantities[l.itemId]})),reason))throw Error('Review was not saved.')}});

 if(!indent)return <Card className="cs-card"><Empty description="Indent not found."/><Button onClick={()=>go({view:'indents'})}>Back to Indent List</Button></Card>;
 const issuing=indent.status==='Approved'||indent.status==='Partially Issued';
 const remaining=indent.items.map(l=>({l,left:(l.approved??0)-(l.issued??0)})).filter(x=>x.left>0).map(x=>`${x.left} ${itemOf(x.l.itemId)?.unit.toLowerCase()??''}`.trim());
 const dash=(v?:number)=>v==null?'—':v;
 return <div className="cs-stack">
  <Space wrap><Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'indents'})}>Back to Indent List</Button>{indent.status==='Draft'&&<><Button icon={<EditOutlined aria-hidden="true"/>} onClick={()=>go({view:'indent-edit',indentId:indent.id})}>Edit Draft</Button><Button type="primary" onClick={()=>onSubmit(indent.id)}>Submit Indent</Button></>}</Space>
  <Card className="cs-card cs-info-card" title="Indent Summary">
   <Descriptions layout="vertical" column={{xs:1,md:2}} colon={false} items={[
    {key:'d',label:'Requesting Department',children:indent.department},
    {key:'b',label:'Requested By',children:indent.requestedBy},
    {key:'r',label:'Request Date / Required By',children:`${fmtDate(indent.date)} / ${fmtDate(indent.requiredBy)}`},
    {key:'p',label:'Priority / Status',children:<Space size={8}>{indent.priority} /<Tag color={statusColor[indent.status]}>{indent.status}</Tag></Space>},
    {key:'m',label:'Remarks',children:indent.purpose||'Not recorded'},
    {key:'i',label:'Linked Stock Issue',children:indent.linkedIssue??'None'}
   ]}/>
  </Card>
  <Card className="cs-card" title="Requested Items">
   <Table className="cs-table" rowKey="itemId" dataSource={indent.items} pagination={false} scroll={{x:860}} columns={[
    {title:'Item Code',dataIndex:'itemId'},
    {title:'Item Name',render:(_:unknown,l:IndentLine)=><strong>{itemOf(l.itemId)?.name??l.itemId}</strong>},
    {title:'Requested Qty',dataIndex:'requested'},
    {title:'Approved Qty',render:(_:unknown,l:IndentLine)=>dash(l.approved)},
    {title:'Issued Qty',render:(_:unknown,l:IndentLine)=>dash(l.issued)},
    {title:'Unit',render:(_:unknown,l:IndentLine)=>itemOf(l.itemId)?.unit??'—'},
    {title:'Item Status',render:(_:unknown,l:IndentLine)=>lineStatus(indent,l)}
   ]}/>
   {issuing&&<div className="cs-table-note"><Button type="primary" icon={<ExportOutlined aria-hidden="true"/>} onClick={()=>go({view:'issue-create',indentId:indent.id})}>Continue Stock Issue</Button><p className="cs-caption">Continue through Stock Transactions / Stock Issue. Remaining approved quantities: {remaining.join(', ')||'none'}. Stock changes only when the issue is confirmed.</p></div>}
  </Card>
  {['Submitted','Under Review'].includes(indent.status)&&<Card className="cs-card" title="Review department request"><Table rowKey="itemId" pagination={false} dataSource={indent.items} columns={[{title:'Item',dataIndex:'itemId'},{title:'Requested',dataIndex:'requested'},{title:'Approved quantity',render:(_,l)=><InputNumber aria-label={'Approved quantity for '+l.itemId} min={0} max={l.requested} precision={0} value={quantities[l.itemId]} onChange={n=>setQuantities(q=>({...q,[l.itemId]:n??0}))}/>}]} /><Input.TextArea aria-label="Review or rejection reason" placeholder="Review notes; required when rejecting" value={reason} maxLength={1000} onChange={e=>setReason(e.target.value)}/><Space wrap style={{marginTop:16}}><Button type="primary" disabled={!indent.items.some(l=>quantities[l.itemId]>0)} onClick={()=>review(true)}>Approve indent</Button><Button danger disabled={!reason.trim()} onClick={()=>review(false)}>Reject with reason</Button></Space></Card>}
  <Card className="cs-card" title="Indent Activity History">
   <Table className="cs-table" rowKey={a=>a.at+a.activity} dataSource={indent.activity} pagination={false} scroll={{x:820}} columns={[
    {title:'Date / Time',render:(_:unknown,a:IndentActivity)=>`${fmtDate(a.at)} · ${fmtTime(a.at)}`},
    {title:'Activity',dataIndex:'activity'},
    {title:'Responsible Staff',dataIndex:'staff'},
    {title:'Details',dataIndex:'details'}
   ]}/>
  </Card>
  <p className="cs-caption">Issued means all approved quantities have been issued. Requested quantities may exceed approved quantities.</p>
 </div>
}
