import { useEffect, useState } from 'react';
import { App, Button, DatePicker, Form, Input, InputNumber, Modal, Select, Space, Table } from 'antd';
import { ArrowLeftOutlined, DeleteOutlined, EditOutlined, PlusOutlined, SearchOutlined } from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import { categories, categoryName, HealthPackage, money, nextCode, packageTotals, PriceRecord, RecordStatus, statuses, toPaise } from './pricingData';
import { PricingSection, PricingStatus, PricingTable, SampleNote, validityLabel } from './PricingUI';
import { Required } from './PricingManagement';

export function PackageList({packages,onCreate,onDetails,onEdit}:{packages:HealthPackage[];onCreate:()=>void;onDetails:(id:string)=>void;onEdit:(id:string)=>void}){
  const [search,setSearch]=useState(''),[status,setStatus]=useState('All statuses'),[page,setPage]=useState(1);
  const rows=packages.filter(p=>`${p.name} ${p.code}`.toLowerCase().includes(search.toLowerCase())&&(status==='All statuses'||p.status===status));
  return <><div className="pp-list-heading"><span className="pp-muted">{packages.length} packages</span><Button type="primary" icon={<PlusOutlined/>} onClick={onCreate}>Create Package</Button></div><div className="dc-card"><div className="dc-card-body"><div className="pp-filters"><label>Search packages<Input prefix={<SearchOutlined/>} aria-label="Search packages" value={search} allowClear placeholder="Search by package name or code" onChange={e=>{setSearch(e.target.value);setPage(1);}}/></label><label>Status<Select showSearch optionFilterProp="label" aria-label="Package status filter" value={status} onChange={v=>{setStatus(v);setPage(1);}} options={['All statuses',...statuses].map(v=>({value:v,label:v}))}/></label><Button onClick={()=>{setSearch('');setStatus('All statuses');setPage(1);}}>Clear Filters</Button></div><PricingTable<HealthPackage> dataSource={rows} scroll={{x:1050}} columns={[
    {title:'Package Code',dataIndex:'code',width:140},{title:'Package Name',dataIndex:'name',width:200,render:(_,r)=><button className="dc-text-link" onClick={()=>onDetails(r.id)}>{r.name}</button>},
    {title:'Included Services',dataIndex:'serviceIds',width:110,render:ids=>ids.length||'Not recorded'},{title:'Package Price',dataIndex:'pricePaise',width:110,render:v=><strong>{money(v)}</strong>},
    {title:'Validity',key:'validity',width:205,render:(_,r)=>validityLabel(r.validFrom,r.validTo)},{title:'Status',dataIndex:'status',width:120,render:v=><PricingStatus status={v}/>},
    {title:'Actions',key:'actions',width:140,render:(_,r)=><Space direction="vertical" size={5}><button className="dc-text-link" onClick={()=>onDetails(r.id)}>View Details</button><button className="dc-text-link" onClick={()=>onEdit(r.id)}>Edit Package</button></Space>},
  ]} pagination={{current:page,pageSize:12,onChange:setPage,showSizeChanger:false,showTotal:(total,range)=>total?`Showing ${range[0]}–${range[1]} of ${total} packages`:'0 packages'}}/></div></div><SampleNote>Not recorded = service composition was not supplied. Illustrative values · Not hospital pricing.</SampleNote></>;
}
export function PackageDetails({record,prices,onEdit,onBack,preview=false,onSave}:{record:HealthPackage;prices:PriceRecord[];onEdit:()=>void;onBack?:()=>void;preview?:boolean;onSave?:()=>void}){
  const totals=packageTotals(record.serviceIds,prices,record.pricePaise);
  return <><div className="pp-columns"><PricingSection title="Package Information" items={[
    ['Package Code',record.code],['Package Name',record.name],['Included Services',record.serviceIds.length||'Not recorded'],
  ]}/><PricingSection title="Validity and Status" items={[
    ['Validity',validityLabel(record.validFrom,record.validTo)],['Status',<PricingStatus status={record.status}/>],
  ]}/></div><PricingSection title="Included Services"><IncludedServices services={totals.services} source/></PricingSection>
    <div className="pp-columns"><PricingSection title="Individual Prices" items={[
      ['Total Individual Price',totals.services.length?money(totals.totalPaise):'Not recorded'],
    ]}/><PricingSection title="Package Price" items={[
      ['Package Price',<strong className="pp-emphasis">{money(record.pricePaise)}</strong>],[totals.savingsPaise<0?'Above Individual Total':'Savings',totals.services.length?<strong className={totals.savingsPaise<0?'pp-premium':'pp-saving'}>{money(Math.abs(totals.savingsPaise))}</strong>:'Not recorded'],
    ]}/></div>
    <div className="pp-form-actions">{preview?<><Button type="primary" onClick={onSave}>Save Package</Button><Button onClick={onEdit}>Back to Edit</Button></>:<><Button type="primary" icon={<EditOutlined/>} onClick={onEdit}>Edit Package</Button><Button icon={<ArrowLeftOutlined/>} onClick={onBack}>Back to Packages</Button></>}</div><SampleNote>Illustrative composition · Individual prices reference existing Category Price List records.</SampleNote>
  </>;
}
function IncludedServices({services,onRemove,source=false}:{services:PriceRecord[];onRemove?:(id:string)=>void;source?:boolean}){
  return <PricingTable<PriceRecord> dataSource={services} pagination={false} scroll={{x:720}} columns={[
    {title:'Service Code',dataIndex:'code',width:145},{title:'Service Name',dataIndex:'name',width:240},{title:'Category',dataIndex:'category',width:130,render:v=>categories.find(c=>c.id===v)?.short||v},{title:'Individual Price (₹)',dataIndex:'amountPaise',width:145,render:money},
    source?{title:'Source',key:'source',width:160,render:()=> 'Category Price List'}:{title:'Action',key:'action',width:100,render:(_,r)=><Button type="link" icon={<DeleteOutlined/>} aria-label={`Remove ${r.name}`} onClick={()=>onRemove?.(r.id)}>Remove</Button>},
  ]}/>;
}
function ServiceSelection({prices,value=[],onChange}:{prices:PriceRecord[];value?:string[];onChange?:(ids:string[])=>void}){
  const [browse,setBrowse]=useState(false),[query,setQuery]=useState(''),[filter,setFilter]=useState('All categories');
  const [picked,setPicked]=useState<string[]>([]);
  const selected=prices.filter(p=>value.includes(p.id));
  const available=prices.filter(p=>`${p.name} ${p.code}`.toLowerCase().includes(query.toLowerCase())&&(filter==='All categories'||p.category===filter));
  return <div className="pp-services"><div className="pp-service-toolbar"><Select showSearch aria-label="Search existing services" placeholder="Search existing services by name or code" value={undefined} optionFilterProp="label" onChange={id=>{if(id)onChange?.([...new Set([...value,id])]);}} options={prices.filter(p=>!value.includes(p.id)).map(p=>({value:p.id,label:`${p.code} · ${p.name} · ${money(p.amountPaise)}`}))}/><Button onClick={()=>{setPicked([...value]);setQuery('');setFilter('All categories');setBrowse(true);}}>Browse Services</Button></div><IncludedServices services={selected} onRemove={id=>onChange?.(value.filter(v=>v!==id))}/>
    <Modal className="dc-modal pp-browse-modal" title="Browse Existing Priced Services" width={960} open={browse} onCancel={()=>setBrowse(false)} footer={<div className="pp-browse-footer"><span>{picked.length} services selected</span><Button onClick={()=>setBrowse(false)}>Cancel</Button><Button type="primary" onClick={()=>{onChange?.([...picked]);setBrowse(false);}}>Add Selected Services</Button></div>}>
      <p className="pp-note">Individual prices are read-only and come from Pricing Management.</p><div className="pp-browse-filters"><Input aria-label="Search service catalog" prefix={<SearchOutlined/>} value={query} allowClear onChange={e=>setQuery(e.target.value)} placeholder="Search services or codes"/><Select showSearch optionFilterProp="label" aria-label="Service category filter" value={filter} onChange={setFilter} options={[{value:'All categories',label:'All categories'},...categories.map(c=>({value:c.id,label:c.name}))]}/></div><PricingTable<PriceRecord> rowSelection={{selectedRowKeys:picked,preserveSelectedRowKeys:true,onChange:keys=>setPicked(keys.map(String))}} dataSource={available} pagination={{pageSize:8,showSizeChanger:false}} scroll={{x:660}} columns={[{title:'Code',dataIndex:'code',width:140},{title:'Service Name',dataIndex:'name',width:240},{title:'Category',dataIndex:'category',render:categoryName},{title:'Individual Price',dataIndex:'amountPaise',render:money},{title:'Status',dataIndex:'status',render:v=><PricingStatus status={v}/>}]}/>
    </Modal>
  </div>;
}
type PackageForm = {code:string;name:string;serviceIds:string[];amount:string;validFrom?:Dayjs;validTo?:Dayjs;status:RecordStatus};
export function PackageEditor({record,prices,packages,onSave,onCancel,onDirty,onPreviewChange,onValidatePreview}:{record?:HealthPackage;prices:PriceRecord[];packages:HealthPackage[];onSave:(record:HealthPackage)=>void;onCancel:()=>void;onDirty:(dirty:boolean)=>void;onPreviewChange:(preview:boolean)=>void;onValidatePreview?:(record:HealthPackage)=>Promise<void>}){
  const [form]=Form.useForm<PackageForm>();const {message}=App.useApp();
  const [id]=useState(()=>record?.id??crypto.randomUUID()),[preview,setPreview]=useState<HealthPackage|null>(null);
  useEffect(()=>()=>{onDirty(false);onPreviewChange(false);},[onDirty,onPreviewChange]);
  const initial:PackageForm={code:record?.code??nextCode('PKG',packages),name:record?.name??'',serviceIds:record?[...record.serviceIds]:[],amount:record?String(record.pricePaise/100):'',validFrom:record?.validFrom?dayjs(record.validFrom):undefined,validTo:record?.validTo?dayjs(record.validTo):undefined,status:record?.status??'Active'};
  const ids=Form.useWatch('serviceIds',form)??initial.serviceIds;const amount=Form.useWatch('amount',form)??initial.amount;
  let price=0;try{price=toPaise(amount);}catch{/* The required amount field reports invalid input. */}
  const totals=packageTotals(ids,prices,price);
  async function showPreview(values:PackageForm){try{
    const next:HealthPackage={id,revision:record?.revision,code:values.code.trim(),name:values.name.trim(),serviceIds:[...values.serviceIds],pricePaise:toPaise(values.amount),validFrom:values.validFrom!.format('YYYY-MM-DD'),validTo:values.validTo!.format('YYYY-MM-DD'),status:values.status,updatedAt:new Date().toISOString()};
    if(onValidatePreview)await onValidatePreview(next);setPreview(next);onPreviewChange(true);window.scrollTo({top:0});
  }catch(e){message.error((e as Error).message);}}
  return <><div hidden={!!preview}><Form form={form} layout="vertical" requiredMark={false} initialValues={initial} onValuesChange={()=>onDirty(true)} onFinish={showPreview} className="pp-form">
    <PricingSection title={record?'Package Information':'Build a Health Package'}><div className="pp-package-identity"><Form.Item name="code" label={<Required>Package Code</Required>} rules={[{required:true,whitespace:true,message:'Enter a package code.'},{validator:(_,v:string)=>packages.some(p=>p.id!==id&&p.code.toLowerCase()===v?.trim().toLowerCase())?Promise.reject(new Error('This package code is already used.')):Promise.resolve()}]}><Input aria-label="Package code" readOnly={!!record} maxLength={60}/></Form.Item><Form.Item name="name" label={<Required>Package Name</Required>} rules={[{required:true,whitespace:true,message:'Enter a package name.'}]}><Input aria-label="Package name" placeholder="Enter package name" maxLength={180}/></Form.Item></div>
      <Form.Item name="serviceIds" label={<Required>Search existing services by name or code</Required>} rules={[{validator:(_,v:string[])=>v?.length?Promise.resolve():Promise.reject(new Error('Select at least one existing priced service.'))}]}><ServiceSelection prices={prices}/></Form.Item>
    </PricingSection>
    <div className="pp-columns"><PricingSection title="Pricing Summary"><dl className="pp-information pp-live-total"><div><dt>Total Individual Price</dt><dd>{money(totals.totalPaise)} <span className="pp-muted">· Calculated</span></dd></div></dl><Form.Item name="amount" label={<Required>Package Price (₹)</Required>} rules={[{required:true,message:'Enter the package price.'},{validator:(_,v)=>{try{toPaise(v);return Promise.resolve();}catch{return Promise.reject(new Error('Enter a valid amount with up to two decimals.'));}}}]}><InputNumber aria-label="Package price" stringMode min="0" max="999999999" precision={2} controls={false} prefix="₹" placeholder="Enter package amount"/></Form.Item><dl className="pp-information"><div><dt>{totals.savingsPaise<0?'Above Individual Total':'Savings'}</dt><dd className={totals.savingsPaise<0?'pp-premium':'pp-saving'}>{amount!==''?money(Math.abs(totals.savingsPaise)):'Enter a package price'}</dd></div></dl></PricingSection>
      <PricingSection title="Validity and Status"><div className="pp-field-grid"><Form.Item name="validFrom" label={<Required>Valid From</Required>} rules={[{required:true,message:'Choose a start date.'}]}><DatePicker inputReadOnly placement="bottomLeft" aria-label="Package valid from" format="DD/MM/YYYY" placeholder="dd/mm/yyyy"/></Form.Item><Form.Item name="validTo" label={<Required>Valid To</Required>} dependencies={['validFrom']} rules={[{required:true,message:'Choose an end date.'},{validator:(_,v:Dayjs)=>v&&form.getFieldValue('validFrom')&&v.isBefore(form.getFieldValue('validFrom'),'day')?Promise.reject(new Error('End date must be on or after the start date.')):Promise.resolve()}]}><DatePicker inputReadOnly placement="bottomLeft" aria-label="Package valid to" format="DD/MM/YYYY" placeholder="dd/mm/yyyy"/></Form.Item></div><Form.Item name="status" label={<Required>Status</Required>} rules={[{required:true}]}><Select showSearch optionFilterProp="label" aria-label="Package record status" options={statuses.map(v=>({value:v,label:v}))}/></Form.Item></PricingSection></div>
    <div className="pp-form-actions"><Button htmlType="submit" type="primary">Preview Package</Button><Button onClick={onCancel}>Cancel</Button></div><SampleNote>{ids.length} services selected · Individual prices are read-only · Illustrative values, not hospital pricing.</SampleNote>
  </Form></div>{preview&&<PackageDetails preview record={preview} prices={prices} onEdit={()=>{setPreview(null);onPreviewChange(false);}} onSave={()=>onSave(preview)}/>}</>;
}
