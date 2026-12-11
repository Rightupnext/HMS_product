import type {RequestHandler} from 'express';
import {service} from './service.js';
import {repository} from './repository.js';
import {workflows} from './workflows.js';
export const controller={
 snapshot:(async(_req,res)=>{res.json(await service.snapshot())}) as RequestHandler,
 master:(async(req,res)=>{res.json(await service.saveMaster(req.body,res.locals.account.id))}) as RequestHandler,
 purchase:(async(req,res)=>{res.json(await service.savePurchase(req.body,res.locals.account.id))}) as RequestHandler,
 place:(async(req,res)=>{res.json(await service.transition(String(req.params.id),req.body,res.locals.account.id,'place'))}) as RequestHandler,
 cancel:(async(req,res)=>{res.json(await service.transition(String(req.params.id),req.body,res.locals.account.id,'cancel'))}) as RequestHandler,
 upload:(async(req,res)=>{res.json(await service.upload(req.body,res.locals.account.id))}) as RequestHandler,
 review:(async(req,res)=>{res.json(await service.review(String(req.params.id),req.body,res.locals.account.id))}) as RequestHandler,
 receipt:(async(req,res)=>{res.json(await service.saveReceipt(req.body,res.locals.account.id))}) as RequestHandler,
 confirmReceipt:(async(req,res)=>{res.json(await service.confirmReceipt(String(req.params.id),req.body,res.locals.account.id))}) as RequestHandler,
 resolveDiscrepancy:(async(req,res)=>{res.json(await service.resolveDiscrepancy(String(req.params.id),req.body,res.locals.account.id))}) as RequestHandler,
 file:(async(req,res)=>{const f=await repository.file(String(req.params.id));res.set({'Content-Type':f.mime,'Content-Disposition':`attachment; filename="${encodeURIComponent(f.fileName)}"`,'X-Content-Type-Options':'nosniff','Cache-Control':'no-store'}).send(Buffer.from(f.file))}) as RequestHandler,
 audit:(async(req,res)=>{res.json(await repository.history(String(req.params.id)))}) as RequestHandler
 ,createSale:(async(req,res)=>{res.status(201).json(await workflows.createSale(req.body,res.locals.account.id))}) as RequestHandler,
 updateSale:(async(req,res)=>{res.json(await workflows.updateSale(String(req.params.id),req.body,res.locals.account.id))}) as RequestHandler,
 saleAction:(async(req,res)=>{res.json(await workflows.saleAction(String(req.params.id),req.body,res.locals.account.id))}) as RequestHandler,
 dispenseAction:(async(req,res)=>{res.json(await workflows.dispenseAction(req.body,res.locals.account.id))}) as RequestHandler,
 createAdjustment:(async(req,res)=>{res.status(201).json(await workflows.createAdjustment(req.body,res.locals.account.id))}) as RequestHandler,
 resolveAdjustment:(async(req,res)=>{res.json(await workflows.resolveAdjustment(String(req.params.id),req.body,res.locals.account.id))}) as RequestHandler,
 createReconciliation:(async(req,res)=>{res.status(201).json(await workflows.createReconciliation(req.body,res.locals.account.id))}) as RequestHandler,
 resolveReconciliation:(async(req,res)=>{res.json(await workflows.resolveReconciliation(String(req.params.id),req.body,res.locals.account.id))}) as RequestHandler
};
