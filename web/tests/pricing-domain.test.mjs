import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import test from 'node:test';

const ts=createRequire(import.meta.url)('typescript');
const filename=fileURLToPath(new URL('../src/features/packaging-pricing/pricingData.ts',import.meta.url));
const source=ts.transpileModule(readFileSync(filename,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
const storage=new Map(),exports={};
vm.runInNewContext(source,{exports,Date,Intl,localStorage:{getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)}});
const data=exports;
const demoExports={};
const demoFile=fileURLToPath(new URL('../src/features/packaging-pricing/pricingDemoData.ts',import.meta.url));
vm.runInNewContext(ts.transpileModule(readFileSync(demoFile,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText,{exports:demoExports,Date,Intl,localStorage:{getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)}});
const sample=()=>JSON.parse(JSON.stringify(demoExports.readPricingDemo()));
test('amounts and package totals retain paise exactly',()=>{
  assert.equal(data.toPaise('0.29'),29);assert.equal(data.toPaise('25.50'),2550);
  assert.throws(()=>data.toPaise('-1'));assert.throws(()=>data.toPaise('1.001'));assert.throws(()=>data.toPaise('NaN'));
  const store=sample(),packageRecord=store.packages.find(p=>p.id==='demo-basic-package');
  const totals=data.packageTotals(packageRecord.serviceIds,store.prices,packageRecord.pricePaise);
  assert.equal(totals.totalPaise,160000);assert.equal(totals.savingsPaise,20000);
});
test('packages reference catalog prices and recalculate after a price edit',()=>{
  const store=sample(),price=store.prices[0],pack=store.packages[0];
  const updated=data.savePrice(store,{...price,serviceType:'General consultation',amountPaise:60000});
  assert.equal(data.packageTotals(pack.serviceIds,updated.prices,pack.pricePaise).totalPaise,170000);
  assert.equal(store.prices[0].amountPaise,50000);assert.equal(updated.packages[0].pricePaise,140000);
});
test('duplicate codes and incomplete consultation records are rejected',()=>{
  const store=sample();
  assert.throws(()=>data.savePrice(store,{...store.prices[0],id:'new',serviceType:'General'}),/already in use/);
  assert.throws(()=>data.savePrice(store,{...store.prices[0],serviceType:''}),/consultation type/);
  assert.throws(()=>data.savePrice(store,{...store.prices[0],serviceType:'General',amountPaise:0.1}),/valid non-negative price/);
});
test('package saving rejects missing, duplicate and unknown service references',()=>{
  const store=sample(),pack=store.packages[0];
  assert.throws(()=>data.savePackage(store,{...pack,serviceIds:[]}),/at least one/);
  assert.throws(()=>data.savePackage(store,{...pack,serviceIds:['missing']}),/unavailable/);
  assert.throws(()=>data.savePackage(store,{...pack,serviceIds:[pack.serviceIds[0],pack.serviceIds[0]]}),/only be included once/);
});
test('validity checks reject reversed and impossible calendar dates',()=>{
  assert.throws(()=>data.validateDates('2026-11-30','2026-11-01',true),/end date/);
  assert.throws(()=>data.validateDates('2026-02-30','2026-03-01',true),/valid dates/);
  assert.throws(()=>data.validateDates('','2026-11-30'),/start date/);
  assert.doesNotThrow(()=>data.validateDates('2026-11-01','2026-11-01',true));
});
test('package updates preserve service prices and do not duplicate the record',()=>{
  const store=sample(),pack=store.packages[0];const updated=data.savePackage(store,{...pack,pricePaise:70000});
  assert.equal(updated.packages.length,store.packages.length);assert.equal(updated.packages[0].pricePaise,70000);
  assert.equal(JSON.stringify(updated.prices),JSON.stringify(store.prices));
});
test('discount percentages are bounded and do not modify catalog prices',()=>{
  const store=sample(),rule=store.discounts[0];
  for(const percentage of [0,-5,101,NaN])assert.throws(()=>data.saveDiscount(store,{...rule,percentage}),/percentage/);
  const updated=data.saveDiscount(store,{...rule,percentage:10});assert.equal(updated.discounts[0].percentage,10);
  assert.equal(JSON.stringify(updated.prices),JSON.stringify(store.prices));
});
test('saved catalog persists and invalid JSON recovers the demo',()=>{
  const store=sample();demoExports.writePricingDemo(store);assert.equal(JSON.stringify(demoExports.readPricingDemo()),JSON.stringify(store));
  storage.set('cdfc-pricing-preview-v1','invalid');assert.equal(demoExports.readPricingDemo().prices.length,8);
  storage.set('cdfc-pricing-preview-v1',JSON.stringify({version:1,prices:[{}],packages:[],discounts:[]}));assert.equal(demoExports.readPricingDemo().prices.length,8);
});
