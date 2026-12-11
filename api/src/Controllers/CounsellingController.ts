import type {Request,Response} from 'express';
import {CounsellingBusinessService} from '../BusinessServices/CounsellingBusinessService.js';
import {FollowUpBusinessService} from '../BusinessServices/FollowUpBusinessService.js';
import {parseBody,parseQuery} from '../Middleware/validate.js';
import {counsellingListQuery,counsellingSchema,followUpListQuery,followUpNoteSchema,followUpOutreachSchema,followUpReminderSchema,followUpTaskSchema} from '../Validators/index.js';

export const CounsellingController={
 list:async(req:Request,res:Response)=>{res.json(await CounsellingBusinessService.list(parseQuery(counsellingListQuery,req)))},
 create:async(req:Request,res:Response)=>{res.status(201).json(await CounsellingBusinessService.create(parseBody(counsellingSchema,req)))},
};

export const FollowUpController={
 list:async(req:Request,res:Response)=>{res.json(await FollowUpBusinessService.list(parseQuery(followUpListQuery,req)))},
 get:async(req:Request<{id:string}>,res:Response)=>{res.json(await FollowUpBusinessService.get(req.params.id))},
 addNote:async(req:Request<{id:string}>,res:Response)=>{res.status(201).json(await FollowUpBusinessService.addNote(req.params.id,parseBody(followUpNoteSchema,req).text,res.locals.account.name))},
 setOutreach:async(req:Request<{id:string}>,res:Response)=>{res.json(await FollowUpBusinessService.setOutreach(req.params.id,parseBody(followUpOutreachSchema,req).status))},
 saveReminder:async(req:Request<{id:string}>,res:Response)=>{res.status(201).json(await FollowUpBusinessService.saveReminder(req.params.id,parseBody(followUpReminderSchema,req),res.locals.account.name))},
 saveTask:async(req:Request<{id:string}>,res:Response)=>{res.json(await FollowUpBusinessService.saveTask(req.params.id,parseBody(followUpTaskSchema,req),res.locals.account.name))},
};
