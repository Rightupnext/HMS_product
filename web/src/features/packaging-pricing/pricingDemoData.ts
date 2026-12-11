import type {PricingStore,PriceRecord,HealthPackage,DiscountRule} from './pricingData';

const stamp='2026-10-27T09:00:00.000Z';
const base={effectiveFrom:'2026-01-01',effectiveTo:'2027-12-31',status:'Active' as const,updatedAt:stamp,department:'General Medicine',specialty:'',unit:'Service'};
const prices:PriceRecord[]=[
  {id:'demo-consultation',code:'CON-001',name:'General consultation',category:'consultation',serviceType:'Outpatient',amountPaise:50000,...base},
  {id:'demo-followup',code:'CON-002',name:'Follow-up consultation',category:'consultation',serviceType:'Follow-up',amountPaise:30000,...base},
  {id:'demo-cbc',code:'INV-001',name:'Complete blood count (CBC)',category:'investigation',serviceType:'Laboratory',amountPaise:45000,...base,department:'Laboratory',unit:'Test'},
  {id:'demo-hba1c',code:'INV-002',name:'HbA1c',category:'investigation',serviceType:'Laboratory',amountPaise:65000,...base,department:'Laboratory',unit:'Test'},
  {id:'demo-procedure',code:'PRO-001',name:'Wound dressing',category:'procedure',serviceType:'Outpatient',amountPaise:80000,...base},
  {id:'demo-surgery',code:'SUR-001',name:'Minor procedure',category:'surgery',serviceType:'Day care',amountPaise:250000,...base,department:'Surgery'},
  {id:'demo-room',code:'ROOM-001',name:'Standard ward bed',category:'room',serviceType:'Inpatient',amountPaise:180000,...base,department:'Inpatient',unit:'Day'},
  {id:'demo-medicine',code:'MED-001',name:'Paracetamol 500 mg',category:'medicine',serviceType:'Pharmacy',amountPaise:1200,...base,department:'Pharmacy',unit:'Tablet'},
];
const packages:HealthPackage[]=[
  {id:'demo-basic-package',code:'PKG-001',name:'Basic health check',serviceIds:['demo-consultation','demo-cbc','demo-hba1c'],pricePaise:140000,validFrom:'2026-01-01',validTo:'2027-12-31',status:'Active',updatedAt:stamp},
  {id:'demo-followup-package',code:'PKG-002',name:'Follow-up care',serviceIds:['demo-followup','demo-cbc'],pricePaise:65000,validFrom:'2026-01-01',validTo:'2027-12-31',status:'Active',updatedAt:stamp},
];
const discounts:DiscountRule[]=[
  {id:'demo-senior-discount',code:'DISC-001',name:'Senior consultation discount',category:'consultation',percentage:10,validFrom:'2026-01-01',validTo:'2027-12-31',status:'Active'},
  {id:'demo-lab-discount',code:'DISC-002',name:'Laboratory discount',category:'investigation',percentage:5,validFrom:'2026-01-01',validTo:'2027-12-31',status:'Active'},
];
const initial=():PricingStore=>({version:1,prices,packages,discounts});
const key='cdfc-pricing-preview-v1';
export function readPricingDemo():PricingStore{
  try {
    const saved=JSON.parse(localStorage.getItem(key)??'null');
    const identity=(r:any)=>r&&['id','code','name','status'].every(k=>typeof r[k]==='string')&&['Active','Inactive','Not specified'].includes(r.status);
    const amount=(v:any)=>Number.isSafeInteger(v)&&v>=0&&v<=99999999900;
    if(saved?.version===1&&Array.isArray(saved.prices)&&Array.isArray(saved.packages)&&Array.isArray(saved.discounts)
      &&saved.prices.every((r:any)=>identity(r)&&amount(r.amountPaise)&&['consultation','investigation','surgery','room','procedure','medicine'].includes(r.category)&&['serviceType','department','specialty','unit','effectiveFrom','effectiveTo','updatedAt'].every(k=>typeof r[k]==='string'))
      &&saved.packages.every((r:any)=>identity(r)&&amount(r.pricePaise)&&Array.isArray(r.serviceIds)&&r.serviceIds.every((id:any)=>typeof id==='string')&&['validFrom','validTo','updatedAt'].every(k=>typeof r[k]==='string'))
      &&saved.discounts.every((r:any)=>identity(r)&&typeof r.category==='string'&&Number.isFinite(r.percentage)&&r.percentage>0&&r.percentage<=100&&typeof r.validFrom==='string'&&typeof r.validTo==='string'))return saved;
  }
  catch { /* Private browsing can disable storage. */ }
  return initial();
}
export function writePricingDemo(store:PricingStore){try{localStorage.setItem(key,JSON.stringify(store));}catch{/* Keep edits for this session. */}}
