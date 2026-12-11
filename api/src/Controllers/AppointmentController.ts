import type {Request,Response} from 'express';
import {AppointmentBusinessService} from '../BusinessServices/AppointmentBusinessService.js';
import {parseBody,parseQuery} from '../Middleware/validate.js';
import {apptListQuery,apptStatusSchema,appointmentSchema,rescheduleSchema} from '../Validators/index.js';

export const AppointmentController={
 list:async(req:Request,res:Response)=>{res.json(await AppointmentBusinessService.list(parseQuery(apptListQuery,req)))},
 get:async(req:Request<{id:string}>,res:Response)=>{res.json(await AppointmentBusinessService.get(req.params.id))},
 book:async(req:Request,res:Response)=>{res.status(201).json(await AppointmentBusinessService.book(parseBody(appointmentSchema,req)))},
 reschedule:async(req:Request<{id:string}>,res:Response)=>{res.json(await AppointmentBusinessService.reschedule(req.params.id,parseBody(rescheduleSchema,req)))},
 setStatus:async(req:Request<{id:string}>,res:Response)=>{await AppointmentBusinessService.setStatus(req.params.id,parseBody(apptStatusSchema,req).status);res.status(204).end()},
};
