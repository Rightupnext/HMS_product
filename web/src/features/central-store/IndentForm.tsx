import {useEffect,useRef,useState} from 'react';
import {Alert,Button,Card,DatePicker,Input,InputNumber,Select,Space,Table} from 'antd';
import {ArrowLeftOutlined,PlusOutlined} from '@ant-design/icons';
import dayjs from 'dayjs';
import {isActiveItem,fmtDate,saleable,storeItems,storeToday} from './storeData';
import {indentDepartments,indentPriorities,itemOf,type Indent,type IndentLine,type IndentPriority} from './indentData';
import type {StoreNav} from './CentralStoreWorkspace';

type Draft={department?:string;requiredBy:string;priority:IndentPriority;purpose:string;items:(IndentLine&{key:number})[]};
let lineKey=0;
const blankLine=()=>({key:++lineKey,itemId:'',requested:0,remarks:''});

export default function IndentForm({indent,userName,go,onSave,onDirty}:{indent?:Indent;userName:string;go:StoreNav;onSave:(draft:Omit<Indent,'id'|'date'|'requestedBy'|'status'|'activity'>,submit:boolean)=>void;onDirty:(dirty:boolean)=>void}){
 const [draft,setDraft]=useState<Draft>(()=>indent?{department:indent.department,requiredBy:indent.requiredBy,priority:indent.priority,purpose:indent.purpose,items:indent.items.map(l=>({...l,key:++lineKey}))}:{requiredBy:'',priority:'Normal',purpose:'',items:[blankLine()]});
 const [errors,setErrors]=useState<string[]>([]);
 const baseline=useRef(JSON.stringify(draft)),dirty=JSON.stringify(draft)!==baseline.current;
 useEffect(()=>{onDirty(dirty)},[dirty]);
 useEffect(()=>()=>onDirty(false),[]);
 const set=(patch:Partial<Draft>)=>setDraft(d=>({...d,...patch}));
 const setLine=(key:number,patch:Partial<IndentLine>)=>setDraft(d=>({...d,items:d.items.map(l=>l.key===key?{...l,...patch}:l)}));
 function validate(){
  const e:string[]=[];
  if(!draft.department)e.push('Select the requesting department.');
  if(!draft.requiredBy)e.push('Select the required-by date.');else if(draft.requiredBy<storeToday)e.push('Required-by date cannot be before the indent date.');
  const lines=draft.items.filter(l=>l.itemId);
  if(!lines.length)e.push('Add at least one requested item.');
  if(lines.some(l=>!l.requested||l.requested<=0))e.push('Enter a requested quantity greater than zero for each item.');
  if(new Set(lines.map(l=>l.itemId)).size!==lines.length)e.push('Each item can be added only once.');
  setErrors(e);return !e.length;
 }
 function save(submit:boolean){if(!validate())return;baseline.current=JSON.stringify(draft);onDirty(false);onSave({department:draft.department!,requiredBy:draft.requiredBy,priority:draft.priority,purpose:draft.purpose.trim(),items:draft.items.filter(l=>l.itemId).map(({key,...l})=>l)},submit)}
 // The workspace asks before discarding unsaved changes on any navigation.
 const leave=()=>go(indent?{view:'indent-details',indentId:indent.id}:{view:'indents'});
 const used=new Set(draft.items.map(l=>l.itemId));
 return <div className="cs-stack">
  <Space wrap><Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'indents'})}>Back to Indent List</Button></Space>
  <Card className="cs-card" title={indent?'Draft departmental indent':'New departmental indent'}>
   {errors.length>0&&<Alert className="cs-form-alert" type="error" showIcon title="Check the indent details" description={<ul>{errors.map(e=><li key={e}>{e}</li>)}</ul>}/>}
   <div className="cs-form-grid">
    <div className="cs-field"><label htmlFor="cs-indent-date">Date</label><Input id="cs-indent-date" readOnly value={fmtDate(indent?.date??storeToday)}/></div>
    <div className="cs-field"><label htmlFor="cs-indent-department">Department *</label><Select showSearch optionFilterProp="label" id="cs-indent-department" placeholder="Select department" value={draft.department} onChange={department=>set({department})} options={indentDepartments.map(value=>({value,label:value}))}/></div>
    <div className="cs-field"><label htmlFor="cs-indent-required">Required by *</label><DatePicker inputReadOnly placement="bottomLeft" id="cs-indent-required" format="DD MMM YYYY" value={draft.requiredBy?dayjs(draft.requiredBy):null} disabledDate={d=>d.format('YYYY-MM-DD')<storeToday} onChange={d=>set({requiredBy:d?.format('YYYY-MM-DD')??''})}/></div>
    <div className="cs-field"><label htmlFor="cs-indent-priority">Priority *</label><Select showSearch optionFilterProp="label" id="cs-indent-priority" value={draft.priority} onChange={priority=>set({priority})} options={indentPriorities.map(value=>({value,label:value}))}/></div>
   </div>
   <p className="cs-caption cs-form-hint">Departments: {indentDepartments.join(', ')}. Priority: {indentPriorities.join(', ')}.</p>
   <div className="cs-field cs-form-row"><label htmlFor="cs-indent-purpose">Purpose</label><Input id="cs-indent-purpose" maxLength={300} placeholder="Reason for this request" value={draft.purpose} onChange={e=>set({purpose:e.target.value})}/></div>
   <div className="cs-form-grid cs-form-grid-2">
    <div className="cs-field"><label htmlFor="cs-indent-id">Indent ID</label><Input id="cs-indent-id" readOnly value={indent?.id??'Automatically assigned on save'}/></div>
    <div className="cs-field"><label htmlFor="cs-indent-by">Requested By</label><Input id="cs-indent-by" readOnly value={indent?.requestedBy??`${userName} · Logged-in staff`}/></div>
   </div>
  </Card>
  <Card className="cs-card" title="Requested Items" extra={<Button icon={<PlusOutlined aria-hidden="true"/>} onClick={()=>set({items:[...draft.items,blankLine()]})}>Add Item</Button>}>
   <Table className="cs-table cs-edit-table" rowKey="key" dataSource={draft.items} pagination={false} scroll={{x:1000}} locale={{emptyText:'No items added. Choose Add Item to request stock.'}} columns={[
    {title:'Item Name / Code',width:260,render:(_:unknown,l:Draft['items'][number])=><Select optionFilterProp="label" aria-label="Item name or code" showSearch={{optionFilterProp:'label'}} placeholder="Search existing inventory" value={l.itemId||undefined} onChange={itemId=>setLine(l.key,{itemId})} options={storeItems.filter(isActiveItem).map(i=>({value:i.id,label:`${i.name} · ${i.id}`,disabled:used.has(i.id)&&i.id!==l.itemId}))} style={{width:'100%'}}/>},
    {title:'Category',render:(_:unknown,l:Draft['items'][number])=>itemOf(l.itemId)?.category??'—'},
    {title:'Available Central Store Stock',render:(_:unknown,l:Draft['items'][number])=>{const i=itemOf(l.itemId);return i?`${saleable(i)} ${i.unit.toLowerCase()} · Reference`:'—'}},
    {title:'Requested Quantity *',width:150,render:(_:unknown,l:Draft['items'][number])=><InputNumber aria-label="Requested quantity" min={1} precision={0} value={l.requested||null} onChange={v=>setLine(l.key,{requested:Number(v)||0})} style={{width:'100%'}}/>},
    {title:'Unit',render:(_:unknown,l:Draft['items'][number])=>itemOf(l.itemId)?.unit??'—'},
    {title:'Item Remarks',width:200,render:(_:unknown,l:Draft['items'][number])=><Input aria-label="Item remarks" maxLength={120} value={l.remarks} onChange={e=>setLine(l.key,{remarks:e.target.value})}/>},
    {title:'Action',render:(_:unknown,l:Draft['items'][number])=><Button type="link" danger onClick={()=>set({items:draft.items.filter(x=>x.key!==l.key)})}>Remove</Button>}
   ]}/>
   <p className="cs-caption cs-table-note">Stock availability is reference information and does not guarantee fulfilment. Drafts do not reserve or reduce stock.</p>
  </Card>
  <Space wrap><Button onClick={()=>save(false)}>Save as Draft</Button><Button type="primary" onClick={()=>save(true)}>Submit Indent</Button><Button onClick={leave}>Cancel</Button></Space>
  <p className="cs-caption">Save as Draft → Draft. Reopen a Draft → Edit the same saved values. Submit Indent → Submitted; requester editing stops unless permitted.</p>
 </div>
}
