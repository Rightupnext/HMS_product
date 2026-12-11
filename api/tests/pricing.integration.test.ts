import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { once } from 'node:events';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import { createApp } from '../src/app.js';
import { prisma } from '../src/Database/prisma.js';
import { hashPassword } from '../src/Auth/password.js';

let server:Server,base='',pricingCookie='',actorId='';
const cookies:Record<string,string>={};const password=randomBytes(20).toString('hex');
let first:any,second:any,pack:any,discount:any;
const priceInput={code:'PRICE-TEST-001',name:'Consultation test',category:'consultation',serviceType:'General consultation',department:'General Medicine',specialty:'Dr. Test',unit:'Per consultation',amountPaise:55025,effectiveFrom:'2026-11-01',effectiveTo:'2026-12-31',status:'Active'};
const packageInput=()=>({code:'PKG-TEST-001',name:'Test care package',serviceIds:[second.id,first.id],pricePaise:75000,validFrom:'2026-11-01',validTo:'2026-11-30',status:'Active'});
const discountInput={code:'DISCOUNT-TEST-001',name:'Test discount',category:'consultation',percentage:7.25,validFrom:'2026-11-01',validTo:'2026-11-30',status:'Not specified'};
async function request(path:string,method='GET',body?:unknown,cookie:string|undefined=pricingCookie,origin?:string){
  const response=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{}),...(origin?{Origin:origin}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});
  return {status:response.status,body:await response.json().catch(()=>null),cookie:response.headers.get('set-cookie')?.split(';')[0]};
}
before(async()=>{
  if(!new URL(process.env.DATABASE_URL!).pathname.startsWith('/hms_pricing_test_'))throw new Error('These tests require the isolated pricing test database runner.');
  const passwordHash=await hashPassword(password);
  for(const role of ['pricing','billing','nurse','doctor','front-office']){
    const account=await prisma.account.create({data:{email:`${role}@pricing.test`,name:`${role} operator`,role,passwordHash}});
    const token=randomBytes(32).toString('hex');await prisma.accountSession.create({data:{accountId:account.id,tokenHash:createHash('sha256').update(token).digest('hex'),expiresAt:new Date(Date.now()+3600000)}});
    cookies[role]=`hms_session=${token}`;if(role==='pricing')actorId=account.id;
  }
  server=createApp().listen(0,'127.0.0.1');await once(server,'listening');const address=server.address();if(!address||typeof address==='string')throw new Error('Test server did not start.');base=`http://127.0.0.1:${address.port}/api`;
});
after(async()=>{if(server){server.closeAllConnections();await new Promise<void>(resolve=>server.close(()=>resolve()));}await prisma.$disconnect();});
test('pricing API requires authentication',async()=>{assert.equal((await request('/pricing/catalog','GET',undefined,'')).status,401);});
test('pricing accounts can sign in through the existing session API',async()=>{
  const result=await request('/auth/login','POST',{email:'pricing@pricing.test',password,role:'pricing'},'');assert.equal(result.status,200);assert.equal(result.body.role,'pricing');assert.ok(result.cookie);assert.equal(result.body.passwordHash,undefined);pricingCookie=result.cookie!;
});
test('connected catalogs start empty and do not seed demo values',async()=>{
  const result=await request('/pricing/catalog');assert.equal(result.status,200);assert.deepEqual(result.body,{version:1,prices:[],packages:[],discounts:[]});
});
test('price creation persists every UI field and uses server timestamps and actor',async()=>{
  const result=await request('/pricing/prices','POST',priceInput);assert.equal(result.status,201);first=result.body;
  for(const [key,value]of Object.entries(priceInput))assert.equal(first[key],value,key);
  assert.match(first.id,/^[0-9a-f-]{36}$/);assert.equal(first.createdBy,actorId);assert.equal(first.updatedBy,actorId);assert.equal(first.revision,1);assert.ok(first.updatedAt);
  const persisted=await prisma.pricingPrice.findUniqueOrThrow({where:{id:first.id}});assert.equal(persisted.amountPaise,55025n);
});
test('invalid price fields and forged server metadata are rejected without writes',async()=>{
  for(const patch of [{amountPaise:-1},{amountPaise:1.5},{amountPaise:100000000000},{category:'other'},{status:'Enabled'},{effectiveFrom:'2026-02-30'},{effectiveTo:'2026-10-01'},{serviceType:''},{createdBy:randomUUID()},{updatedAt:'2000-01-01T00:00:00Z'}])assert.equal((await request('/pricing/prices','POST',{...priceInput,code:randomUUID(),...patch})).status,400,JSON.stringify(patch));
  assert.equal(await prisma.pricingPrice.count(),1);
});
test('codes are unique regardless of letter case',async()=>{assert.equal((await request('/pricing/prices','POST',{...priceInput,code:priceInput.code.toLowerCase()})).status,409);});
test('price lists support search and category/status filters; details return 404s',async()=>{
  const result=await request('/pricing/prices?category=consultation&status=Active&search=Consultation');assert.equal(result.body.length,1);assert.equal(result.body[0].id,first.id);
  assert.equal((await request(`/pricing/prices/${randomUUID()}`)).status,404);assert.equal((await request('/pricing/prices/bad-id')).status,400);assert.equal((await request(`/pricing/prices/${first.id}`)).body.id,first.id);
});
test('price edits preserve identity, update all fields and reject stale revisions',async()=>{
  const input={...priceInput,name:'Updated consultation',serviceType:'Specialist',department:'Foot care',specialty:'Dr. Updated',unit:'Per service',amountPaise:60025,effectiveFrom:'2026-11-02',effectiveTo:'2027-01-01',status:'Inactive',revision:first.revision};
  const result=await request(`/pricing/prices/${first.id}`,'PUT',input);assert.equal(result.status,200);assert.equal(result.body.revision,2);for(const[key,value]of Object.entries(input))if(key!=='revision')assert.equal(result.body[key],value);first=result.body;
  assert.equal((await request(`/pricing/prices/${first.id}`,'PUT',input)).status,409);assert.equal((await request(`/pricing/prices/${first.id}`,'PUT',{...input,code:'CHANGED',revision:2})).status,400);
});
test('non-consultation optional fields round trip as empty strings',async()=>{
  const result=await request('/pricing/prices','POST',{code:'PRICE-TEST-002',name:'Investigation test',category:'investigation',amountPaise:30075,status:'Active'});assert.equal(result.status,201);second=result.body;for(const key of ['serviceType','department','specialty','unit','effectiveFrom','effectiveTo'])assert.equal(second[key],'');
});
test('server package preview calculates exact totals and does not write records',async()=>{
  const result=await request('/pricing/packages/preview','POST',packageInput());assert.equal(result.status,200);assert.equal(result.body.totalPaise,90100);assert.equal(result.body.savingsPaise,15100);assert.equal(await prisma.pricingPackage.count(),0);
  assert.equal((await request('/pricing/packages/preview','POST',{...packageInput(),totalPaise:1})).status,400);
});
test('package creation persists the full header and ordered service relationships',async()=>{
  const input=packageInput(),result=await request('/pricing/packages','POST',input);assert.equal(result.status,201);pack=result.body;for(const[key,value]of Object.entries(input))assert.deepEqual(pack[key],value,key);assert.equal(pack.totalPaise,90100);assert.equal(pack.revision,1);assert.equal(await prisma.pricingPackageService.count(),2);
});
test('invalid package references and validity cannot leave partial headers or links',async()=>{
  for(const patch of [{serviceIds:[]},{serviceIds:[randomUUID()]},{serviceIds:[first.id,first.id]},{validTo:'2026-10-01'},{validFrom:'2026-02-30'}])assert.equal((await request('/pricing/packages','POST',{...packageInput(),code:randomUUID(),...patch})).status,400);
  assert.equal(await prisma.pricingPackage.count(),1);assert.equal(await prisma.pricingPackageService.count(),2);
});
test('package updates atomically replace services and reject stale writes',async()=>{
  const input={...packageInput(),name:'Updated package',serviceIds:[first.id],pricePaise:50000,validFrom:'2026-11-03',validTo:'2026-12-01',status:'Inactive',revision:1};
  const result=await request(`/pricing/packages/${pack.id}`,'PUT',input);assert.equal(result.status,200);pack=result.body;assert.equal(pack.revision,2);assert.equal(pack.totalPaise,60025);assert.equal(pack.savingsPaise,10025);assert.deepEqual(pack.serviceIds,[first.id]);assert.equal(await prisma.pricingPackageService.count(),1);
  assert.equal((await request(`/pricing/packages/${pack.id}`,'PUT',input)).status,409);assert.equal(await prisma.pricingPackageService.count(),1);assert.equal((await request(`/pricing/packages/${pack.id}`)).body.pricePaise,50000);
});
test('discounts persist every field and validate percentage and dates',async()=>{
  const result=await request('/pricing/discounts','POST',discountInput);assert.equal(result.status,201);discount=result.body;for(const[key,value]of Object.entries(discountInput))assert.equal(discount[key],value);
  for(const patch of [{percentage:0},{percentage:101},{percentage:1.001},{validTo:'2026-10-01'},{category:'bad'}])assert.equal((await request('/pricing/discounts','POST',{...discountInput,code:randomUUID(),...patch})).status,400);
  const updated=await request(`/pricing/discounts/${discount.id}`,'PUT',{...discountInput,name:'Updated rule',category:'medicine',percentage:10.5,status:'Inactive',revision:1});assert.equal(updated.status,200);discount=updated.body;assert.equal(discount.revision,2);assert.equal(discount.category,'medicine');assert.equal(discount.percentage,10.5);
});
test('billing can read the catalog; unauthorized roles and origins cannot change it',async()=>{
  assert.equal((await request('/pricing/catalog','GET',undefined,cookies.billing)).status,200);
  assert.equal((await request('/pricing/prices','POST',priceInput,cookies.billing)).status,403);
  assert.equal((await request('/pricing/catalog','GET',undefined,cookies.nurse)).status,403);assert.equal((await request('/pricing/catalog','GET',undefined,cookies.doctor)).status,403);
  assert.equal((await request('/patients')).status,403);
  assert.equal((await request('/pricing/prices','POST',priceInput,pricingCookie,'https://untrusted.example')).status,403);
});
test('foreign keys protect services referenced by a package',async()=>{await assert.rejects(prisma.pricingPrice.delete({where:{id:first.id}}));assert.equal((await request(`/pricing/packages/${pack.id}`)).body.serviceIds.length,1);});
test('concurrent edits allow only one update for the same revision',async()=>{
  const input={...discountInput,revision:discount.revision};
  const results=await Promise.all([request(`/pricing/discounts/${discount.id}`,'PUT',{...input,name:'Concurrent A'}),request(`/pricing/discounts/${discount.id}`,'PUT',{...input,name:'Concurrent B'})]);assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
});
test('audit history records successful mutations with authenticated actor and snapshots',async()=>{
  const result=await request(`/pricing/audit/package/${pack.id}`);assert.equal(result.status,200);assert.equal(result.body.length,2);assert.ok(result.body.every((event:any)=>event.actorId===actorId));assert.equal(result.body.find((event:any)=>event.action==='Updated').snapshot.before.serviceIds.length,2);assert.equal(result.body.find((event:any)=>event.action==='Updated').snapshot.after.serviceIds.length,1);
});
