import { Router } from 'express';
import type { PricingPrice, PricingDiscount } from '@prisma/client';
import { prisma, Prisma, type Db } from '../Database/prisma.js';
import { HttpError } from '../Utilities/HttpError.js';
import { fromDbDate, toDbDate } from '../Utilities/dates.js';
import { createPriceSchema, updatePriceSchema, createPackageSchema, updatePackageSchema, createDiscountSchema, updateDiscountSchema, idSchema, listQuerySchema, type PriceInput, type PackageInput, type DiscountInput } from './validation.js';

const packageInclude={services:{orderBy:{position:'asc' as const},include:{price:true}}};
type PackageRow=Prisma.PricingPackageGetPayload<{include:typeof packageInclude}>;
const priceDTO=(row:PricingPrice)=>({...row,amountPaise:Number(row.amountPaise),effectiveFrom:row.effectiveFrom?fromDbDate(row.effectiveFrom):'',effectiveTo:row.effectiveTo?fromDbDate(row.effectiveTo):'',createdAt:row.createdAt.toISOString(),updatedAt:row.updatedAt.toISOString()});
const discountDTO=(row:PricingDiscount)=>({...row,percentage:Number(row.percentage),validFrom:fromDbDate(row.validFrom),validTo:fromDbDate(row.validTo),createdAt:row.createdAt.toISOString(),updatedAt:row.updatedAt.toISOString()});
const packageDTO=(row:PackageRow)=>{
  const services=row.services.map(item=>priceDTO(item.price));
  const totalPaise=services.reduce((sum,p)=>sum+p.amountPaise,0);
  return {...row,pricePaise:Number(row.pricePaise),validFrom:fromDbDate(row.validFrom),validTo:fromDbDate(row.validTo),serviceIds:row.services.map(item=>item.priceId),services,totalPaise,savingsPaise:totalPaise-Number(row.pricePaise),createdAt:row.createdAt.toISOString(),updatedAt:row.updatedAt.toISOString()};
};
const priceData=(input:PriceInput)=>({...input,amountPaise:BigInt(input.amountPaise),effectiveFrom:input.effectiveFrom?toDbDate(input.effectiveFrom):null,effectiveTo:input.effectiveTo?toDbDate(input.effectiveTo):null});
const discountData=(input:DiscountInput)=>({...input,percentage:new Prisma.Decimal(input.percentage),validFrom:toDbDate(input.validFrom),validTo:toDbDate(input.validTo)});
const packageData=({serviceIds:_,...input}:PackageInput)=>({...input,pricePaise:BigInt(input.pricePaise),validFrom:toDbDate(input.validFrom),validTo:toDbDate(input.validTo)});
function immutableCode(before:string,after:string){if(before!==after)throw HttpError.badRequest('The record code cannot be changed after creation.');}
function currentRevision(expected:number,actual:number){if(expected!==actual)throw HttpError.conflict('This record was changed by another user. Refresh the catalog before editing again.');}
async function audit(db:Db,entityType:string,entityId:string,actorId:string,before:unknown,after:unknown){
  await db.pricingAudit.create({data:{entityType,entityId,actorId,action:before?'Updated':'Created',snapshot:{before:before??null,after} as Prisma.InputJsonValue}});
}
async function servicesFor(db:Db,ids:string[]){
  const prices=await db.pricingPrice.findMany({where:{id:{in:ids}}});
  if(prices.length!==ids.length)throw HttpError.badRequest('One or more selected priced services do not exist. Refresh the catalog.');
  return ids.map(id=>priceDTO(prices.find(price=>price.id===id)!));
}

/** Authenticated pricing catalog. No request seeds or imports demonstration records. */
export function pricingRoutes(){
  const r=Router();
  r.use((req,res,next)=>{
    const role=res.locals.account?.role;
    if(!['pricing','front-office','billing'].includes(role))throw new HttpError(403,'Pricing, front-office or billing access is required.');
    if(!['GET','HEAD','OPTIONS'].includes(req.method)&&!['pricing','front-office'].includes(role))throw new HttpError(403,'Pricing or front-office access is required to change the catalog.');
    res.set('Cache-Control','no-store');next();
  });
  r.get('/catalog',async(_req,res)=>{
    const catalog=await prisma.$transaction(async tx=>({version:1,prices:(await tx.pricingPrice.findMany({orderBy:{updatedAt:'desc'}})).map(priceDTO),packages:(await tx.pricingPackage.findMany({include:packageInclude,orderBy:{updatedAt:'desc'}})).map(packageDTO),discounts:(await tx.pricingDiscount.findMany({orderBy:{updatedAt:'desc'}})).map(discountDTO)}));
    res.json(catalog);
  });
  r.get('/prices',async(req,res)=>{
    const query=listQuerySchema.parse(req.query);
    const rows=await prisma.pricingPrice.findMany({where:{category:query.category,status:query.status,...(query.search?{OR:[{name:{contains:query.search}},{code:{contains:query.search}},{department:{contains:query.search}}]}:{})},orderBy:{updatedAt:'desc'}});
    res.json(rows.map(priceDTO));
  });
  r.get('/prices/:id',async(req,res)=>{const row=await prisma.pricingPrice.findUnique({where:{id:idSchema.parse(req.params.id)}});if(!row)throw HttpError.notFound('Price');res.json(priceDTO(row));});
  r.post('/prices',async(req,res)=>{
    const input=createPriceSchema.parse(req.body),actorId=res.locals.account.id as string;
    const saved=await prisma.$transaction(async tx=>{const row=await tx.pricingPrice.create({data:{...priceData(input),createdBy:actorId,updatedBy:actorId}});const dto=priceDTO(row);await audit(tx,'price',row.id,actorId,null,dto);return dto;});
    res.status(201).json(saved);
  });
  r.put('/prices/:id',async(req,res)=>{
    const id=idSchema.parse(req.params.id),{revision,...input}=updatePriceSchema.parse(req.body),actorId=res.locals.account.id as string;
    const saved=await prisma.$transaction(async tx=>{
      const before=await tx.pricingPrice.findUnique({where:{id}});if(!before)throw HttpError.notFound('Price');immutableCode(before.code,input.code);currentRevision(revision,before.revision);
      const result=await tx.pricingPrice.updateMany({where:{id,revision},data:{...priceData(input),updatedBy:actorId,revision:{increment:1}}});currentRevision(1,result.count);
      const dto=priceDTO(await tx.pricingPrice.findUniqueOrThrow({where:{id}}));await audit(tx,'price',id,actorId,priceDTO(before),dto);return dto;
    });res.json(saved);
  });
  r.get('/packages',async(req,res)=>{
    const query=listQuerySchema.omit({category:true}).parse(req.query);
    const rows=await prisma.pricingPackage.findMany({where:{status:query.status,...(query.search?{OR:[{name:{contains:query.search}},{code:{contains:query.search}}]}:{})},include:packageInclude,orderBy:{updatedAt:'desc'}});res.json(rows.map(packageDTO));
  });
  r.post('/packages/preview',async(req,res)=>{
    const input=createPackageSchema.parse(req.body),services=await servicesFor(prisma,input.serviceIds),totalPaise=services.reduce((sum,p)=>sum+p.amountPaise,0);
    res.json({...input,services,totalPaise,savingsPaise:totalPaise-input.pricePaise});
  });
  r.get('/packages/:id',async(req,res)=>{const row=await prisma.pricingPackage.findUnique({where:{id:idSchema.parse(req.params.id)},include:packageInclude});if(!row)throw HttpError.notFound('Package');res.json(packageDTO(row));});
  r.post('/packages',async(req,res)=>{
    const input=createPackageSchema.parse(req.body),actorId=res.locals.account.id as string;
    const saved=await prisma.$transaction(async tx=>{
      await servicesFor(tx,input.serviceIds);
      const row=await tx.pricingPackage.create({data:{...packageData(input),createdBy:actorId,updatedBy:actorId,services:{create:input.serviceIds.map((priceId,position)=>({priceId,position}))}},include:packageInclude});
      const dto=packageDTO(row);await audit(tx,'package',row.id,actorId,null,dto);return dto;
    });res.status(201).json(saved);
  });
  r.put('/packages/:id',async(req,res)=>{
    const id=idSchema.parse(req.params.id),{revision,...input}=updatePackageSchema.parse(req.body),actorId=res.locals.account.id as string;
    const saved=await prisma.$transaction(async tx=>{
      const before=await tx.pricingPackage.findUnique({where:{id},include:packageInclude});if(!before)throw HttpError.notFound('Package');immutableCode(before.code,input.code);currentRevision(revision,before.revision);
      await servicesFor(tx,input.serviceIds);
      const result=await tx.pricingPackage.updateMany({where:{id,revision},data:{...packageData(input),updatedBy:actorId,revision:{increment:1}}});currentRevision(1,result.count);
      await tx.pricingPackageService.deleteMany({where:{packageId:id}});
      await tx.pricingPackageService.createMany({data:input.serviceIds.map((priceId,position)=>({packageId:id,priceId,position}))});
      const dto=packageDTO(await tx.pricingPackage.findUniqueOrThrow({where:{id},include:packageInclude}));await audit(tx,'package',id,actorId,packageDTO(before),dto);return dto;
    });res.json(saved);
  });
  r.get('/discounts',async(req,res)=>{
    const query=listQuerySchema.parse(req.query);const rows=await prisma.pricingDiscount.findMany({where:{category:query.category,status:query.status,...(query.search?{OR:[{name:{contains:query.search}},{code:{contains:query.search}}]}:{})},orderBy:{updatedAt:'desc'}});res.json(rows.map(discountDTO));
  });
  r.get('/discounts/:id',async(req,res)=>{const row=await prisma.pricingDiscount.findUnique({where:{id:idSchema.parse(req.params.id)}});if(!row)throw HttpError.notFound('Discount rule');res.json(discountDTO(row));});
  r.post('/discounts',async(req,res)=>{
    const input=createDiscountSchema.parse(req.body),actorId=res.locals.account.id as string;
    const saved=await prisma.$transaction(async tx=>{const row=await tx.pricingDiscount.create({data:{...discountData(input),createdBy:actorId,updatedBy:actorId}});const dto=discountDTO(row);await audit(tx,'discount',row.id,actorId,null,dto);return dto;});res.status(201).json(saved);
  });
  r.put('/discounts/:id',async(req,res)=>{
    const id=idSchema.parse(req.params.id),{revision,...input}=updateDiscountSchema.parse(req.body),actorId=res.locals.account.id as string;
    const saved=await prisma.$transaction(async tx=>{
      const before=await tx.pricingDiscount.findUnique({where:{id}});if(!before)throw HttpError.notFound('Discount rule');immutableCode(before.code,input.code);currentRevision(revision,before.revision);
      const result=await tx.pricingDiscount.updateMany({where:{id,revision},data:{...discountData(input),updatedBy:actorId,revision:{increment:1}}});currentRevision(1,result.count);
      const dto=discountDTO(await tx.pricingDiscount.findUniqueOrThrow({where:{id}}));await audit(tx,'discount',id,actorId,discountDTO(before),dto);return dto;
    });res.json(saved);
  });
  r.get('/audit/:type/:id',async(req,res)=>{
    const entityType=req.params.type;if(!['price','package','discount'].includes(String(entityType)))throw HttpError.badRequest('Select a valid pricing record type.');
    res.json(await prisma.pricingAudit.findMany({where:{entityType:String(entityType),entityId:idSchema.parse(req.params.id)},orderBy:{createdAt:'desc'},take:100}));
  });
  return r;
}
