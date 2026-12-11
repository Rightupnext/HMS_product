import type {Request,Response} from 'express';
import {PatientBusinessService} from '../BusinessServices/PatientBusinessService.js';
import {parseBody,parseQuery} from '../Middleware/validate.js';
import {patientListQuery,registrationSchema} from '../Validators/index.js';

export const PatientController={
 list:async(req:Request,res:Response)=>{res.json(await PatientBusinessService.list(parseQuery(patientListQuery,req)))},
 get:async(req:Request<{id:string}>,res:Response)=>{res.json(await PatientBusinessService.get(req.params.id))},
 create:async(req:Request,res:Response)=>{res.status(201).json(await PatientBusinessService.create(parseBody(registrationSchema,req)))},
 update:async(req:Request<{id:string}>,res:Response)=>{res.json(await PatientBusinessService.update(req.params.id,parseBody(registrationSchema,req)))},
 visits:async(req:Request<{id:string}>,res:Response)=>{res.json(await PatientBusinessService.visits(req.params.id))},
};
