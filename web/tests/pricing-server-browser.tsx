import React from 'react';
import {createRoot} from 'react-dom/client';
import {App,ConfigProvider} from 'antd';
import PricingWorkspace from '../src/features/packaging-pricing/PricingWorkspace';
import {initialPricing,PRICING_STORAGE_KEY} from '../src/features/packaging-pricing/pricingData';
import 'antd/dist/reset.css';
import '../src/shared/styles/app.css';
import '../src/shared/styles/hms-theme.css';
const seed=initialPricing(),priceId=crypto.randomUUID(),packageId=crypto.randomUUID(),discountId=crypto.randomUUID();
let catalog:any={version:1,prices:[{...seed.prices[0],id:priceId,code:'SERVER-PRICE-001',name:'Server consultation',serviceType:'General consultation',revision:1,amountPaise:55025}],packages:[{...seed.packages[2],id:packageId,code:'SERVER-PKG-001',name:'Server care package',serviceIds:[priceId],pricePaise:50000,revision:1}],discounts:[{...seed.discounts[0],id:discountId,code:'SERVER-RULE-001',name:'Server discount',revision:1}]};
const requests:{path:string;method:string;body:any}[]=[];let failWrite=false,failLoad=false;
localStorage.setItem(PRICING_STORAGE_KEY,'CONNECTED_MODE_MUST_NOT_WRITE_THIS');
const originalFetch=window.fetch.bind(window);
window.fetch=async(input,init)=>{
 const path=new URL(String(input),location.origin).pathname;if(!path.startsWith('/api/pricing'))return originalFetch(input,init);
 const method=init?.method??'GET',body=init?.body?JSON.parse(String(init.body)):undefined;requests.push({path,method,body});
 const respond=(data:any,status=200)=>Promise.resolve(new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}}));
 if(method==='GET'){if(failLoad)return respond({message:'Simulated catalog outage'},503);return respond(structuredClone(catalog));}
 if(failWrite){failWrite=false;return respond({message:'Simulated save failure'},503);}
 if(path.endsWith('/preview')){const services=body.serviceIds.map((id:string)=>catalog.prices.find((p:any)=>p.id===id));const totalPaise=services.reduce((sum:number,p:any)=>sum+p.amountPaise,0);return respond({...body,services,totalPaise,savingsPaise:totalPaise-body.pricePaise});}
 const entity=path.includes('/prices')?'prices':path.includes('/packages')?'packages':'discounts';
 const old=method==='PUT'?catalog[entity].find((r:any)=>r.id===path.split('/').at(-1)):undefined;
 const record={...body,id:old?.id??crypto.randomUUID(),revision:(old?.revision??0)+1,updatedAt:new Date().toISOString()};
 if(entity==='packages'){record.services=record.serviceIds.map((id:string)=>catalog.prices.find((p:any)=>p.id===id));record.totalPaise=record.services.reduce((sum:number,p:any)=>sum+p.amountPaise,0);record.savingsPaise=record.totalPaise-record.pricePaise;}
 catalog[entity]=old?catalog[entity].map((r:any)=>r.id===record.id?record:r):[record,...catalog[entity]];return respond(record,old?200:201);
};
const style=document.createElement('style');style.textContent='*,*:before,*:after{animation:none!important;transition:none!important}.ant-zoom-appear,.ant-zoom-appear-start,.ant-zoom-enter,.ant-zoom-enter-start{opacity:1!important;transform:none!important}';document.head.append(style);
createRoot(document.querySelector('#root')!).render(<ConfigProvider><App><PricingWorkspace demo={false}/></App></ConfigProvider>);
const pause=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms));
async function wait(fn:()=>any,label:string){for(let i=0;i<150;i++){const value=fn();if(value)return value;await pause(60);}throw Error('Timed out: '+label);}
const button=(text:string)=>[...document.querySelectorAll('button')].find(b=>b.textContent?.trim()===text)!;
function input(selector:string,value:string){const element=document.querySelector(selector) as HTMLInputElement;Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(element,value);element.dispatchEvent(new Event('input',{bubbles:true}));}
async function route(path:string,selector:string){location.hash='pricing/'+path;await wait(()=>document.querySelector(selector),path);await pause(100);}
const checks:string[]=[];const check=(value:any,text:string)=>{if(!value)throw Error(text);checks.push(text);};
try{
 await wait(()=>document.querySelector('.pp-category-grid'),'connected catalog');check(document.querySelector('.pp-category-footer')?.textContent?.includes('1 price items'),'Connected mode loads API records instead of local demo data');
 await route('prices/consultation/'+priceId+'/edit','[aria-label="Base price"]');input('[aria-label="Item name"]','Updated server consultation');input('[aria-label="Base price"]','600.25');failWrite=true;button('Save Price').click();await wait(()=>requests.some(r=>r.method==='PUT'),'failed API save');await pause(130);check((document.querySelector('[aria-label="Item name"]') as HTMLInputElement)?.value==='Updated server consultation','Failed server saves preserve the current draft');check(localStorage.getItem(PRICING_STORAGE_KEY)==='CONNECTED_MODE_MUST_NOT_WRITE_THIS','Server failures never fall back to browser storage');
 button('Save Price').click();await wait(()=>document.querySelector('.pp-detail-actions'),'saved server price');check(catalog.prices[0].amountPaise===60025&&catalog.prices[0].revision===2,'Server price updates use canonical amounts and revisions');
 const write=requests.filter(r=>r.path.endsWith('/prices/'+priceId)&&r.method==='PUT').at(-1)!;check(write.body.revision===1&&!('updatedAt'in write.body)&&!('id'in write.body)&&write.body.serviceType==='General consultation','Price requests include every editable field and omit server-managed metadata');
 await route('prices/consultation/new','[aria-label="Item name"]');input('[aria-label="Item name"]','New connected price');input('[aria-label="Service type"]','General consultation');input('[aria-label="Base price"]','999.99');button('Save Price').click();await wait(()=>document.querySelector('.pp-detail-actions'),'created server price');const created=catalog.prices.find((p:any)=>p.name==='New connected price');check(!!created&&location.hash.includes(created.id),'New records navigate using the server-generated ID');
 await route('packages/'+packageId+'/edit','[aria-label="Package price"]');input('[aria-label="Package price"]','400');button('Preview Package').click();await wait(()=>button('Save Package'),'server package preview');check(requests.some(r=>r.path.endsWith('/packages/preview'))&&document.querySelector('.pp-saving')?.textContent?.includes('200.25'),'Package preview uses the server service prices and calculates savings');button('Save Package').click();await wait(()=>button('Edit Package'),'saved server package');check(catalog.packages[0].pricePaise===40000&&catalog.packages[0].revision===2,'Package saving calls the revision-checked backend update');
 await route('discounts','.pp-filters');button('View Details').click();await wait(()=>button('Edit Rule'),'discount details');button('Edit Rule').click();await wait(()=>document.querySelector('[aria-label="Discount percentage"]'),'discount form');input('[aria-label="Discount percentage"]','12.5');button('Save Rule').click();await wait(()=>catalog.discounts[0].percentage===12.5,'discount save');check(requests.some(r=>r.path.endsWith('/discounts/'+discountId)&&r.method==='PUT'&&r.body.revision===1),'Discount saves use the backend and include the current revision');
 await pause(100);failLoad=true;button('Refresh catalog').click();await wait(()=>document.querySelector('.ant-alert')?.textContent?.includes('Pricing catalog unavailable'),'API load error');check(!document.querySelector('.pp-category-grid')&&localStorage.getItem(PRICING_STORAGE_KEY)==='CONNECTED_MODE_MUST_NOT_WRITE_THIS','Catalog outages show an error without substituting demo data');failLoad=false;button('Retry').click();await wait(()=>document.querySelector('.pp-filters'),'retry');check(catalog.prices.length===2,'Catalog retry restores the server records');
 document.body.dataset.testResults=JSON.stringify({passed:checks.length,checks});
}catch(error){document.body.dataset.testResults=JSON.stringify({failed:(error as Error).message,passed:checks.length,checks});}
