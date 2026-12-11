// Idempotent illustrative records for the local development database only.
import {randomUUID} from 'node:crypto';
const base='http://127.0.0.1:4000/api';
let cookie='';
async function call(path,method='GET',body){
 const response=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:body===undefined?undefined:JSON.stringify(body)});
 if(path==='/auth/login')cookie=response.headers.get('set-cookie')?.split(';')[0]??'';
 const data=await response.json();if(!response.ok)throw new Error(`${path}: ${data.message??response.status}`);return data;
}
await call('/auth/login','POST',{email:'demo@cdfc',password:'demo',role:'pharmacy'});
let state=await call('/pharmacy');
async function master(kind,code,name,data){let found=state.masters.find(item=>item.code===code);if(found)return found;found=await call('/pharmacy/masters','PUT',{id:randomUUID(),revision:0,kind,code,name,active:true,data});state.masters.push(found);return found}
const category=await master('category','CAT-DEMO','General medicines',{description:'Illustrative category'});
const supplier=await master('supplier','SUP-DEMO','Demo Medical Distributors',{contact:'Sample contact',phone:'',email:'',gstin:'',type:'Distributor',address:'',city:'',state:'',pincode:'',paymentTerms:'Net 30 days',creditLimit:0,drugLicense:'',bankName:'',accountNumber:'',ifsc:'',notes:''});
async function medicine(code,name,unit,reorderLevel){return master('medicine',code,name,{generic:name,strength:'500 mg',dosageForm:unit==='Capsules'?'Capsule':'Tablet',categoryId:category.id,manufacturer:'Demo manufacturer',unit,mrp:30,reorderLevel,minimumStock:reorderLevel,narcotic:false,route:'Oral',packSize:'10',storage:'Room temperature',barcode:'',prescriptionRequired:true})}
const paracetamol=await medicine('MED-DEMO-001','Paracetamol 500 mg','Tablets',60);
const amoxicillin=await medicine('MED-DEMO-002','Amoxicillin 500 mg','Capsules',40);
await medicine('MED-DEMO-003','Metformin 500 mg','Tablets',50);
if(!state.purchases.some(item=>item.data?.notes==='Illustrative purchase order'))await call('/pharmacy/purchases','PUT',{id:randomUUID(),revision:0,supplierId:supplier.id,orderDate:'2026-10-27',expectedDate:'2026-10-30',notes:'Illustrative purchase order',lines:[{medicineId:paracetamol.id,quantity:500,pricePaise:200,taxRate:5},{medicineId:amoxicillin.id,quantity:100,pricePaise:700,taxRate:5}]});
state=await call('/pharmacy');
console.log(JSON.stringify({masters:state.masters.length,medicines:state.masters.filter(item=>item.kind==='medicine').length,suppliers:state.masters.filter(item=>item.kind==='supplier').length,purchases:state.purchases.length,batches:state.batches.length},null,2));
