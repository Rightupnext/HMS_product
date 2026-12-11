export type RecordRow=Record<string,any> & {id:string};
export const sections=[['dashboard','Dashboard'],['patients','Patient Overview'],['clinical','Clinical Performance'],['laboratory','Laboratory & Pharmacy'],['financial','Financial Overview'],['revenue','Revenue Overview'],['inventory','Inventory Overview'],['followups','Follow-up & Alerts']] as const;
export const views:Record<string,[string,string][]>= {
 dashboard:[['overview','Overview']],patients:[['overview','Overview'],['op','OP Patients'],['ip','IP Patients'],['movement','Admissions & Discharges'],['beds','Bed Occupancy']],
 clinical:[['overview','Overview'],['doctor','Doctor Consultation Details'],['department','Department Performance Details']],
 laboratory:[['overview','Laboratory & Pharmacy'],['lab','Laboratory Overview'],['workload','Laboratory Workload Details'],['pharmacy','Pharmacy Sales Overview'],['sales','Pharmacy Sales Details']],
 financial:[['overview','Overview'],['bills','Billing Summary Details'],['collections','Collections Details'],['outstanding','Outstanding Amounts Details']],
 revenue:[['overview','Overview'],['daily','Daily Revenue Details'],['monthly','Monthly Revenue Details']],inventory:[['overview','Overview'],['position','Inventory Position Details'],['expiry','Expiring Medicines Details']],
 followups:[['overview','Overview'],['summary','Follow-up Overview'],['details','Follow-up Details'],['alerts','Operational Alerts'],['alert','Alert Details']]
};
export const sourceNames=['visits','admissions','beds','followups','investigations','bills','payments','pharmacyStock','pharmacySales','store','departments'] as const;
export type Source=typeof sourceNames[number];
export type Snapshot=Partial<Record<Source,RecordRow[]>>;
export const day=(v:any)=>String(v??'').slice(0,10);
export const num=(v:any)=>Number.isFinite(Number(v))?Number(v):0;
export const money=(v:any)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(num(v));
export const completed=(r:RecordRow)=>/completed|reviewed|released|finalized|paid|discharged/i.test(r.status??'');
export function filterRows(rows:RecordRow[],f:{from:string;to:string;search?:string;department?:string;doctor?:string;status?:string;category?:string;location?:string;priority?:string;medicine?:string;paymentMode?:string}){
 return rows.filter(r=>(!r.date||day(r.date)>=f.from&&day(r.date)<=f.to)&&(!f.medicine||r.name===f.medicine)&&(!f.paymentMode||r.paymentMode===f.paymentMode)&&(!f.search||[r.reference,r.patientName,r.name,r.department,r.doctorName,r.batch].join(' ').toLowerCase().includes(f.search.toLowerCase()))&&(['department','doctor','status','category','location','priority'] as const).every(k=>!f[k]||String(r[k==='doctor'?'doctorName':k]??'')===f[k]));
}
export function dailyRows(rows:RecordRow[],from:string,to:string){
 const days:RecordRow[]=[];let d=new Date(from+'T12:00:00');const end=new Date(to+'T12:00:00');
 for(let i=0;d<=end&&i<366;i++,d.setDate(d.getDate()+1)){const date=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');const rs=rows.filter(r=>day(r.date)===date);days.push({id:date,date,total:rs.length,completed:rs.filter(completed).length,pending:rs.filter(r=>!completed(r)).length,amount:rs.reduce((s,r)=>s+num(r.net??r.amount),0)});}return days;
}
export function group(rows:RecordRow[],key:string):RecordRow[]{return [...new Set(rows.map(r=>String(r[key]||'Not recorded')))].map(name=>{const rs=rows.filter(r=>String(r[key]||'Not recorded')===name);return {id:name,name,total:rs.length,completed:rs.filter(completed).length,pending:rs.filter(r=>!completed(r)).length,amount:rs.reduce((s,r)=>s+num(r.net??r.amount),0)}})}
export function aggregatePeriods(rows:RecordRow[],period:string):RecordRow[]{
 if(period==='daily')return rows;
 const key=(date:string)=>{if(period==='monthly')return date.slice(0,7);const d=new Date(date+'T12:00:00');d.setDate(d.getDate()-d.getDay());return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
 return [...new Set(rows.map(r=>key(r.date)))].map(date=>{const rs=rows.filter(r=>key(r.date)===date);return {id:date,date,...Object.fromEntries(['total','completed','pending','amount','admissions','discharges','movement'].map(k=>[k,rs.reduce((s,r)=>s+num(r[k]),0)])),opening:rs[0]?.opening,closing:rs.at(-1)?.closing}});
}
export function stockRows(data:Snapshot,asOf:string):RecordRow[]{return [...(data.pharmacyStock??[]),...(data.store??[])].map(r=>{const expired=Boolean(r.expiry&&day(r.expiry)<asOf);const available=expired||/blocked|held/i.test(r.status)?0:num(r.available??r.quantity);const minimum=r.minimum==null?null:num(r.minimum);return {...r,available,status:expired?'Expired':available<=0?'Out of Stock':minimum===null?'Needs Review':available<minimum?'Low Stock':'In Stock',days:r.expiry?Math.ceil((new Date(day(r.expiry)+'T12:00:00').getTime()-new Date(asOf+'T12:00:00').getTime())/86400000):null}})}
export function operationalAlerts(data:Snapshot,asOf:string):RecordRow[]{
 const stock=stockRows(data,asOf);return [
 ...stock.filter(r=>['Expired','Low Stock','Needs Review'].includes(r.status)).map(r=>({id:'stock-'+r.id,reference:'STOCK-'+r.reference,name:r.status==='Expired'?'Expired stock remains on hand':r.status==='Low Stock'?'Stock below configured minimum':'Missing inventory minimum',department:r.category==='Medicines'?'Pharmacy':'Central Store',category:'Inventory',priority:r.status==='Expired'?'Critical':r.status==='Low Stock'?'High':'Low',status:'Open',date:asOf,source:r.reference,description:`${r.name} · ${r.batch}. Available: ${r.available} ${r.unit??''}. ${r.expiry?'Expiry: '+day(r.expiry):'Expiry not recorded.'}`,history:[]})),
 ...(data.investigations??[]).filter(r=>!completed(r)).map(r=>({id:'lab-'+r.id,reference:r.reference,name:'Pending laboratory request',department:'Laboratory',category:'Laboratory',priority:'High',status:'Open',date:r.date,source:r.reference,description:r.name+' · '+r.patientName,history:[]})),
 ...(data.bills??[]).filter(r=>r.status!=='Cancelled'&&num(r.net)>num(r.paid)).map(r=>({id:'bill-'+r.id,reference:r.reference,name:'Outstanding bill balance',department:'Finance',category:'Billing',priority:'Medium',status:'Open',date:r.date,source:r.reference,description:`${r.patientName} · Outstanding ${money(num(r.net)-num(r.paid))}`,history:[]}))
 ];
}
export function csv(rows:RecordRow[],columns:string[]){const cell=(v:any)=>'"'+String(v??'').replace(/^[=+@\-]/,"'$&").replaceAll('"','""')+'"';return '\ufeff'+[columns,...rows.map(r=>columns.map(k=>r[k]??''))].map(r=>r.map(cell).join(',')).join('\r\n')}
