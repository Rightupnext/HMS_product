export const categories = [
  { id:'consultation', name:'Consultation Pricing', description:'Consultation fees', short:'Consultation' },
  { id:'investigation', name:'Investigation Pricing', description:'Laboratory and diagnostic prices', short:'Investigation' },
  { id:'surgery', name:'Surgery Pricing', description:'Surgical service prices', short:'Surgery' },
  { id:'room', name:'Room Tariffs', description:'Ward, room and bed tariffs', short:'Room' },
  { id:'procedure', name:'Procedure Pricing', description:'Clinical procedure prices', short:'Procedure' },
  { id:'medicine', name:'Medicine Pricing', description:'Medicine price records', short:'Medicine' },
] as const;
export type CategoryId = typeof categories[number]['id'];
export type RecordStatus = 'Active'|'Inactive'|'Not specified';
export type PriceRecord = {
  id:string;code:string;name:string;category:CategoryId;serviceType:string;department:string;specialty:string;
  unit:string;amountPaise:number;effectiveFrom:string;effectiveTo:string;status:RecordStatus;updatedAt:string;revision?:number;
};
export type HealthPackage = {
  id:string;code:string;name:string;serviceIds:string[];pricePaise:number;validFrom:string;validTo:string;
  status:RecordStatus;updatedAt:string;revision?:number;
};
export type DiscountRule = {
  id:string;code:string;name:string;category:CategoryId;percentage:number;validFrom:string;validTo:string;status:RecordStatus;revision?:number;
};
export type PricingStore = { version:1;prices:PriceRecord[];packages:HealthPackage[];discounts:DiscountRule[] };
export const statuses:RecordStatus[] = ['Active','Inactive','Not specified'];
export const categoryName = (id:CategoryId) => categories.find(c=>c.id===id)?.name ?? id;
export const money = (paise:number) => new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:paise%100===0?0:2,maximumFractionDigits:2}).format(paise/100);
export function toPaise(value:unknown):number {
  const text=String(value??'').trim();
  if(!/^\d+(\.\d{1,2})?$/.test(text)) throw new Error('Enter a non-negative INR amount with up to two decimal places.');
  const [whole,fraction='']=text.split('.');const paise=Number(whole)*100+Number(fraction.padEnd(2,'0'));
  if(!Number.isSafeInteger(paise)||paise>99999999900)throw new Error('The amount is too large.');
  return paise;
}
export function packageTotals(serviceIds:string[],prices:PriceRecord[],pricePaise:number) {
  const unique=[...new Set(serviceIds)];
  const services=unique.map(id=>prices.find(p=>p.id===id)).filter((p):p is PriceRecord=>!!p);
  const totalPaise=services.reduce((sum,p)=>sum+p.amountPaise,0);
  return {services,totalPaise,savingsPaise:totalPaise-pricePaise,missingIds:unique.filter(id=>!prices.some(p=>p.id===id))};
}
const isoDate=(value:string)=>/^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
export function validateDates(from:string,to:string,required=false) {
  if(required&&(!from||!to))throw new Error('Choose the validity start and end dates.');
  if((from&&!isoDate(from))||(to&&!isoDate(to)))throw new Error('Enter valid dates.');
  if(to&&!from)throw new Error('Choose a start date before setting an end date.');
  if(from&&to&&to<from)throw new Error('The end date must be on or after the start date.');
}
function validateMoney(value:number) {if(!Number.isSafeInteger(value)||value<0||value>99999999900)throw new Error('Enter a valid non-negative price.');}
function validateIdentity(record:{id:string;name:string;code:string;status:RecordStatus},others:{id:string;code:string}[]) {
  if(!record.name.trim()||!record.code.trim())throw new Error('Enter a name and code.');
  if(!statuses.includes(record.status))throw new Error('Select a valid status.');
  if(others.some(r=>r.id!==record.id&&r.code.toLowerCase()===record.code.trim().toLowerCase()))throw new Error('This code is already in use.');
}
export function savePrice(store:PricingStore,record:PriceRecord):PricingStore {
  validateIdentity(record,store.prices);validateMoney(record.amountPaise);validateDates(record.effectiveFrom,record.effectiveTo);
  if(!categories.some(c=>c.id===record.category))throw new Error('Select a valid pricing category.');
  if(record.category==='consultation'&&!record.serviceType.trim())throw new Error('Enter the consultation type.');
  return {...store,prices:store.prices.some(r=>r.id===record.id)?store.prices.map(r=>r.id===record.id?record:r):[record,...store.prices]};
}
export function savePackage(store:PricingStore,record:HealthPackage):PricingStore {
  validateIdentity(record,store.packages);validateMoney(record.pricePaise);validateDates(record.validFrom,record.validTo,true);
  if(!record.serviceIds.length)throw new Error('Select at least one existing priced service.');
  if(new Set(record.serviceIds).size!==record.serviceIds.length)throw new Error('A service can only be included once.');
  if(packageTotals(record.serviceIds,store.prices,record.pricePaise).missingIds.length)throw new Error('A selected service is unavailable. Review the included services.');
  return {...store,packages:store.packages.some(r=>r.id===record.id)?store.packages.map(r=>r.id===record.id?record:r):[record,...store.packages]};
}
export function saveDiscount(store:PricingStore,record:DiscountRule):PricingStore {
  validateIdentity(record,store.discounts);validateDates(record.validFrom,record.validTo,true);
  if(!categories.some(c=>c.id===record.category))throw new Error('Select a valid category.');
  if(!Number.isFinite(record.percentage)||record.percentage<=0||record.percentage>100)throw new Error('Enter a percentage greater than 0 and up to 100.');
  return {...store,discounts:store.discounts.some(r=>r.id===record.id)?store.discounts.map(r=>r.id===record.id?record:r):[record,...store.discounts]};
}
export function nextCode(prefix:string,records:{code:string}[]):string {
  let index=1;while(records.some(r=>r.code.toUpperCase()===`${prefix}-${String(index).padStart(3,'0')}`))index++;
  return `${prefix}-${String(index).padStart(3,'0')}`;
}
