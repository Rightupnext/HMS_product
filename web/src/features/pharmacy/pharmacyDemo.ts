import type {State} from './service';

// Illustrative records for the standalone design preview. No hospital data is implied.
const categoryId='00000000-0000-4000-8000-000000000101';
const supplierId='00000000-0000-4000-8000-000000000102';
const paracetamolId='00000000-0000-4000-8000-000000000103';
const amoxicillinId='00000000-0000-4000-8000-000000000104';
const metforminId='00000000-0000-4000-8000-000000000105';
const medicine=(id:string,code:string,name:string,unit:string,reorderLevel:number)=>({id,kind:'medicine' as const,code,name,active:true,revision:1,data:{generic:name,strength:code==='MED-DEMO-003'?'500 mg':'500 mg',dosageForm:unit==='Capsules'?'Capsule':'Tablet',categoryId,manufacturer:'Demo manufacturer',unit,mrp:30,reorderLevel,minimumStock:reorderLevel,narcotic:false,route:'Oral',packSize:'10',storage:'Room temperature',barcode:'',prescriptionRequired:true}});

export const pharmacyDemo:State={
 masters:[
  {id:categoryId,kind:'category',code:'CAT-DEMO',name:'General medicines',active:true,revision:1,data:{description:'Illustrative category'}},
  {id:supplierId,kind:'supplier',code:'SUP-DEMO',name:'Demo Medical Distributors',active:true,revision:1,data:{contact:'Sample contact',phone:'',email:'',gstin:'',type:'Distributor',address:'',city:'',state:'',pincode:'',paymentTerms:'Net 30 days',creditLimit:0,drugLicense:'',bankName:'',accountNumber:'',ifsc:'',notes:''}},
  medicine(paracetamolId,'MED-DEMO-001','Paracetamol 500 mg','Tablets',60),
  medicine(amoxicillinId,'MED-DEMO-002','Amoxicillin 500 mg','Capsules',40),
  medicine(metforminId,'MED-DEMO-003','Metformin 500 mg','Tablets',50)
 ],
 purchases:[{id:'00000000-0000-4000-8000-000000000106',number:'PUR-DEMO-001',supplierId,status:'Ordered',revision:2,totalPaise:180000,data:{orderDate:'2026-10-27',expectedDate:'2026-10-30',notes:'Illustrative purchase order',lines:[{medicineId:paracetamolId,quantity:500,pricePaise:200,taxRate:5,name:'Paracetamol 500 mg',code:'MED-DEMO-001',unit:'Tablets',received:0},{medicineId:amoxicillinId,quantity:100,pricePaise:700,taxRate:5,name:'Amoxicillin 500 mg',code:'MED-DEMO-002',unit:'Capsules',received:0}],supplier:{id:supplierId,name:'Demo Medical Distributors',code:'SUP-DEMO'}}}],
 invoices:[],receipts:[],discrepancies:[],
 batches:[
  {id:'00000000-0000-4000-8000-000000000107',medicineId:paracetamolId,batch:'PAR-DEMO-A',quantity:270,expiry:'2027-12-31',source:'Illustrative receipt'},
  {id:'00000000-0000-4000-8000-000000000108',medicineId:amoxicillinId,batch:'AMX-DEMO-A',quantity:25,expiry:'2027-06-30',source:'Illustrative receipt'},
  {id:'00000000-0000-4000-8000-000000000109',medicineId:metforminId,batch:'MET-DEMO-A',quantity:100,expiry:'2026-11-30',source:'Illustrative receipt'}
 ],
 operations:[],prescriptions:[],movements:[]
};
