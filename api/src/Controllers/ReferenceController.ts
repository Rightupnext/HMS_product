import type {Request,Response} from 'express';
import {ReferenceBusinessService} from '../BusinessServices/ReferenceBusinessService.js';

export const ReferenceController={
 doctors:async(_req:Request,res:Response)=>{res.json(await ReferenceBusinessService.doctors())},
 departments:async(_req:Request,res:Response)=>{res.json(await ReferenceBusinessService.departments())},
 /** 200 only when the database answers, so the frontend falls back to local data otherwise. */
 health:async(_req:Request,res:Response)=>{const db=await ReferenceBusinessService.health();res.status(db?200:503).json({status:db?'ok':'degraded',database:db?'up':'down'})},
};
