import type {Request,Response} from 'express';
import {AdmissionBusinessService} from '../BusinessServices/AdmissionBusinessService.js';
import {parseBody,parseQuery} from '../Middleware/validate.js';
import {admissionSchema,dischargeSchema,ipListQuery,transferSchema} from '../Validators/index.js';

export const AdmissionController={
 settlement:async(req:Request<{id:string}>,res:Response)=>{res.json(await AdmissionBusinessService.settlement(req.params.id))},
 list:async(req:Request,res:Response)=>{res.json(await AdmissionBusinessService.list(parseQuery(ipListQuery,req)))},
 admit:async(req:Request,res:Response)=>{res.status(201).json(await AdmissionBusinessService.admit(parseBody(admissionSchema,req)))},
 transfer:async(req:Request<{id:string}>,res:Response)=>{await AdmissionBusinessService.transfer(req.params.id,parseBody(transferSchema,req).bed,res.locals.account.id);res.status(204).end()},
 discharge:async(req:Request<{id:string}>,res:Response)=>{await AdmissionBusinessService.discharge(req.params.id,parseBody(dischargeSchema,req).summary);res.status(204).end()},
 cancel:async(req:Request<{id:string}>,res:Response)=>{await AdmissionBusinessService.cancel(req.params.id);res.status(204).end()},
 intimate:async(req:Request<{id:string}>,res:Response)=>{await AdmissionBusinessService.intimate(req.params.id);res.status(204).end()},
};

export const BedController={
 overview:async(_req:Request,res:Response)=>{res.json(await AdmissionBusinessService.bedOverview())},
 vacant:async(_req:Request,res:Response)=>{res.json(await AdmissionBusinessService.vacantBeds())},
};
