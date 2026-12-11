import type {Request,Response} from 'express';
import {OpVisitBusinessService} from '../BusinessServices/OpVisitBusinessService.js';
import {parseBody,parseQuery} from '../Middleware/validate.js';
import {opListQuery,opStatusSchema,opVisitSchema} from '../Validators/index.js';

export const OpVisitController={
 list:async(req:Request,res:Response)=>{res.json(await OpVisitBusinessService.list(parseQuery(opListQuery,req)))},
 create:async(req:Request,res:Response)=>{res.status(201).json(await OpVisitBusinessService.create(parseBody(opVisitSchema,req)))},
 setStatus:async(req:Request<{id:string}>,res:Response)=>{await OpVisitBusinessService.setStatus(req.params.id,parseBody(opStatusSchema,req).status);res.status(204).end()},
};
