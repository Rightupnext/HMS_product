import {useEffect,useState} from 'react';
import {Alert,AutoComplete,Button,Checkbox,Space,Tag} from 'antd';
import {api} from '../../shared/api/http';
import {serverMode} from '../../shared/api/dataSource';
import {pharmacyDemo} from '../pharmacy/pharmacyDemo';
import {stock} from '../pharmacy/service';
import type {RxItem} from './prescriptionRecords';
export type MedicineAvailability={id:string;code:string;name:string;generic:string;strength:string;unit:string;availableStock:number};
export function StockMedicinePicker({item,onChange,disabled}:{item:RxItem;onChange:(p:Partial<RxItem>)=>void;disabled:boolean}){
 const [items,setItems]=useState<MedicineAvailability[]>([]),[error,setError]=useState(''),[loading,setLoading]=useState(false);
 async function refresh(){setLoading(true);try{const rows=serverMode?await api.get<MedicineAvailability[]>('/doctor/medicine-stock'):pharmacyDemo.masters.filter(m=>m.kind==='medicine'&&m.active).map(m=>({id:m.id,code:m.code,name:m.name,generic:String(m.data.generic??''),strength:String(m.data.strength??''),unit:String(m.data.unit??''),availableStock:stock(pharmacyDemo,m.id)}));setItems(rows);setError('')}catch(e){setError((e as Error).message)}finally{setLoading(false)}}
 useEffect(()=>{void refresh()},[]);
 const selected=items.find(m=>m.id===item.medicineId||m.name.toLowerCase()===item.drug.trim().toLowerCase());
 const unavailable=!selected||selected.availableStock<=0;
 return <div className="rx-field"><label>Medicine *</label><AutoComplete disabled={disabled} value={item.drug} style={{width:'100%'}} options={items.map(m=>({value:m.name,label:<span>{m.name} · {m.strength} · {m.availableStock} {m.unit}</span>,search:m.name+' '+m.code+' '+m.generic,id:m.id}))} filterOption={(q,o)=>String(o?.search??'').toLowerCase().includes(q.toLowerCase())} onChange={drug=>onChange({drug,medicineId:undefined,suggestedToBuy:false})} onSelect={(_,o)=>{const m=items.find(i=>i.id===o.id)!;onChange({drug:m.name,generic:m.generic,medicineId:m.id,suggestedToBuy:false})}} placeholder="Search medicine name, code or generic"/>
 <Space wrap><Button type="link" size="small" loading={loading} onClick={()=>void refresh()}>Refresh stock</Button>{selected&&<Tag color={selected.availableStock>0?'green':'orange'}>{selected.availableStock>0?`${selected.availableStock} ${selected.unit} in stock`:'Out of stock'}</Tag>}</Space>
 {error&&<Alert type="warning" title="Stock could not be checked" description={error}/>}
 {item.drug.trim()&&unavailable&&<><p>{selected?'No eligible stock is available.':'This medicine is not in the current stock catalogue.'}</p><Checkbox disabled={disabled} checked={!!item.suggestedToBuy} onChange={e=>onChange({suggestedToBuy:e.target.checked})}>Suggested to buy externally</Checkbox></>}
 <small>Stock is checked for selection only. It is deducted when Pharmacy confirms dispensing.</small></div>
}
