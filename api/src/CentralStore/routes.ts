import {Router,type Request,type Response} from 'express';
import {z} from 'zod';
import {HttpError} from '../Utilities/HttpError.js';
import {items as masterItems,categories as masterCategories,vendors as masterVendors,locations as masterLocations} from './master.js';
import {adjustments,grns,indents,issues,purchaseOrders,purchaseRequests,returns,snapshot} from './service.js';
import {categoryInput,itemInput,locationInput,masterCode,statusInput,vendorInput,adjustmentInput,adjustmentReject,adjustmentReview,docNo,grnInput,grnVerification,indentInput,issueInput,poInput,poStatusInput,prInput,returnInput,returnVerify,withSubmit} from './validation.js';
import type {Actor} from './types.js';
import {prisma,Prisma} from '../Database/prisma.js';
import {hospitalToday} from '../Utilities/dates.js';
import {loadSnapshot} from './snapshot.js';
import {calculateReport,parseReportFilters,reportKind} from './reports.js';

const actor=(res:Response):Actor=>({id:res.locals.account.id,name:res.locals.account.name});
const no=(req:Request)=>docNo.parse(req.params.no);
const parse=<T extends z.ZodTypeAny>(schema:T,body:unknown):z.infer<T>=>schema.parse(body??{});
/** Every mutation answers with the affected document id, any posting blockers and the refreshed state. */
const reply=async(res:Response,work:Promise<{id?:string;blockers?:string[]}>,status=200)=>{const result=await work;res.status(status).json({...result,snapshot:await snapshot()})};

/** Central store & procurement API. Only central store accounts can read or change these records. */
export function centralStoreRoutes(){
 const r=Router();
 r.use((_req,res,next)=>{if(res.locals.account?.role!=='central-store')throw new HttpError(403,'Central store access is required.');next()});
 r.get('/snapshot',async(_req,res)=>{res.json(await snapshot())});
 // Read-only: every query runs against one consistent database version, including detail records.
 r.get('/reports/:kind',async(req,res)=>{
  const kind=reportKind.parse(req.params.kind),filters=parseReportFilters(kind,req.query,hospitalToday());
  const result=await prisma.$transaction(async tx=>{
   const state=await loadSnapshot(tx);
   return {kind,filters,generatedAt:new Date().toISOString(),rows:calculateReport(kind,state,filters),snapshot:state};
  },{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead,timeout:20000});
  res.set('Cache-Control','no-store').json(result);
 });

 const code=(req:Request)=>masterCode.parse(req.params.code);
 r.post('/items',async(req,res)=>reply(res,masterItems.save(actor(res),undefined,parse(itemInput,req.body)),201));
 r.put('/items/:code',async(req,res)=>reply(res,masterItems.save(actor(res),code(req),parse(itemInput,req.body))));
 r.post('/items/:code/status',async(req,res)=>reply(res,masterItems.setStatus(actor(res),code(req),parse(statusInput,req.body).active)));
 r.post('/categories',async(req,res)=>reply(res,masterCategories.save(actor(res),undefined,parse(categoryInput,req.body)),201));
 r.put('/categories/:code',async(req,res)=>reply(res,masterCategories.save(actor(res),code(req),parse(categoryInput,req.body))));
 r.post('/categories/:code/status',async(req,res)=>reply(res,masterCategories.setStatus(actor(res),code(req),parse(statusInput,req.body).active)));
 r.post('/vendors',async(req,res)=>reply(res,masterVendors.save(actor(res),undefined,parse(vendorInput,req.body)),201));
 r.put('/vendors/:code',async(req,res)=>reply(res,masterVendors.save(actor(res),code(req),parse(vendorInput,req.body))));
 r.post('/vendors/:code/status',async(req,res)=>reply(res,masterVendors.setStatus(actor(res),code(req),parse(statusInput,req.body).active)));
 r.post('/locations',async(req,res)=>reply(res,masterLocations.save(actor(res),undefined,parse(locationInput,req.body)),201));
 r.put('/locations/:code',async(req,res)=>reply(res,masterLocations.save(actor(res),code(req),parse(locationInput,req.body))));
 r.post('/locations/:code/status',async(req,res)=>reply(res,masterLocations.setStatus(actor(res),code(req),parse(statusInput,req.body).active)));

 const indentBody=withSubmit(indentInput);
 r.post('/indents',async(req,res)=>{const b=parse(indentBody,req.body);await reply(res,indents.save(actor(res),undefined,b.data,b.submit),201)});
 r.put('/indents/:no',async(req,res)=>{const b=parse(indentBody,req.body);await reply(res,indents.save(actor(res),no(req),b.data,b.submit))});
 r.post('/indents/:no/decision',async(req,res)=>reply(res,indents.decision(actor(res),no(req),z.object({approve:z.boolean(),lines:z.array(z.object({itemId:z.string().min(1),approved:z.number().int().min(0).max(100000000)})).max(500),reason:z.string().trim().max(1000).default('')}).parse(req.body))));
 r.post('/indents/:no/submit',async(req,res)=>reply(res,indents.submit(actor(res),no(req))));
 r.delete('/indents/:no',async(req,res)=>reply(res,indents.remove(actor(res),no(req))));

 const prBody=withSubmit(prInput);
 r.post('/purchase-requests',async(req,res)=>{const b=parse(prBody,req.body);await reply(res,purchaseRequests.save(actor(res),undefined,b.data,b.submit),201)});
 r.put('/purchase-requests/:no',async(req,res)=>{const b=parse(prBody,req.body);await reply(res,purchaseRequests.save(actor(res),no(req),b.data,b.submit))});
 r.post('/purchase-requests/:no/submit',async(req,res)=>reply(res,purchaseRequests.submit(actor(res),no(req))));
 r.delete('/purchase-requests/:no',async(req,res)=>reply(res,purchaseRequests.remove(actor(res),no(req))));
 r.post('/purchase-requests/:no/review',async(req,res)=>{const b=parse(z.object({approve:z.boolean()}),req.body);await reply(res,purchaseRequests.review(actor(res),no(req),b.approve))});

 const poBody=withSubmit(poInput);
 r.post('/purchase-orders',async(req,res)=>{const b=parse(poBody,req.body);await reply(res,purchaseOrders.save(actor(res),undefined,b.data,b.submit),201)});
 r.put('/purchase-orders/:no',async(req,res)=>{const b=parse(poBody,req.body);await reply(res,purchaseOrders.save(actor(res),no(req),b.data,b.submit))});
 r.post('/purchase-orders/:no/status',async(req,res)=>{const b=parse(poStatusInput,req.body);await reply(res,purchaseOrders.advance(actor(res),no(req),b.to))});

 const grnBody=withSubmit(grnInput);
 r.post('/grns',async(req,res)=>{const b=parse(grnBody,req.body);await reply(res,grns.save(actor(res),undefined,b.data,b.submit),201)});
 r.put('/grns/:no',async(req,res)=>{const b=parse(grnBody,req.body);await reply(res,grns.save(actor(res),no(req),b.data,b.submit))});
 r.post('/grns/:no/verification',async(req,res)=>{const b=parse(grnVerification,req.body);await reply(res,grns.saveVerification(actor(res),no(req),b))});
 r.post('/grns/:no/submit-approval',async(req,res)=>{const b=parse(grnVerification,req.body);await reply(res,grns.submitForApproval(actor(res),no(req),b))});
 r.post('/grns/:no/post',async(req,res)=>reply(res,grns.post(actor(res),no(req))));

 const issueBody=z.object({data:issueInput,confirm:z.boolean().default(false)});
 r.post('/issues',async(req,res)=>{const b=parse(issueBody,req.body);await reply(res,issues.save(actor(res),undefined,b.data,b.confirm),201)});
 r.put('/issues/:no',async(req,res)=>{const b=parse(issueBody,req.body);await reply(res,issues.save(actor(res),no(req),b.data,b.confirm))});
 r.post('/issues/:no/confirm',async(req,res)=>reply(res,issues.confirm(actor(res),no(req))));
 r.post('/issues/:no/cancel',async(req,res)=>reply(res,issues.cancel(actor(res),no(req))));

 const returnBody=withSubmit(returnInput);
 r.post('/returns',async(req,res)=>{const b=parse(returnBody,req.body);await reply(res,returns.save(actor(res),undefined,b.data,b.submit),201)});
 r.put('/returns/:no',async(req,res)=>{const b=parse(returnBody,req.body);await reply(res,returns.save(actor(res),no(req),b.data,b.submit))});
 r.post('/returns/:no/verify',async(req,res)=>{const b=parse(returnVerify,req.body);await reply(res,returns.verify(actor(res),no(req),b.decision,b.notes))});

 const adjustmentBody=withSubmit(adjustmentInput);
 r.post('/adjustments',async(req,res)=>{const b=parse(adjustmentBody,req.body);await reply(res,adjustments.save(actor(res),undefined,b.data,b.submit),201)});
 r.put('/adjustments/:no',async(req,res)=>{const b=parse(adjustmentBody,req.body);await reply(res,adjustments.save(actor(res),no(req),b.data,b.submit))});
 r.post('/adjustments/:no/submit',async(req,res)=>reply(res,adjustments.submit(actor(res),no(req))));
 r.post('/adjustments/:no/cancel',async(req,res)=>reply(res,adjustments.cancel(actor(res),no(req))));
 r.post('/adjustments/:no/approve',async(req,res)=>{const b=parse(adjustmentReview,req.body);await reply(res,adjustments.approve(actor(res),no(req),b.reviewRemarks))});
 r.post('/adjustments/:no/reject',async(req,res)=>{const b=parse(adjustmentReject,req.body);await reply(res,adjustments.reject(actor(res),no(req),b.reason,b.reviewRemarks))});
 r.post('/adjustments/:no/post',async(req,res)=>reply(res,adjustments.post(actor(res),no(req))));
 return r;
}
