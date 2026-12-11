import type {ErrorRequestHandler,RequestHandler} from 'express';
import {ZodError} from 'zod';
import {Prisma} from '../Database/prisma.js';
import {HttpError} from '../Utilities/HttpError.js';

export const notFound:RequestHandler=(req,res)=>{res.status(404).json({message:`No route for ${req.method} ${req.path}.`})};

/** Converts thrown errors into `{message, details?}` JSON responses. */
export const errorHandler:ErrorRequestHandler=(err,_req,res,_next)=>{
 if(err instanceof HttpError){res.status(err.status).json({message:err.message,details:err.details});return}
 if(err instanceof ZodError){res.status(400).json({message:err.issues.map(i=>i.message).join(', ')+'.',details:err.issues.map(i=>({path:i.path.join('.'),message:i.message}))});return}
 if(err instanceof Prisma.PrismaClientKnownRequestError){
  if(err.code==='P2002'){res.status(409).json({message:'This record conflicts with an existing one. Refresh and try again.',details:err.meta});return}
  if(err.code==='P2034'){res.status(409).json({message:'Another user changed these records. Refresh and try again.'});return}
  if(err.code==='P2025'){res.status(404).json({message:'Record not found.'});return}
 }
 if(err instanceof Prisma.PrismaClientInitializationError){res.status(503).json({message:'The database is not reachable.'});return}
 if((err as {type?:string}).type==='entity.too.large'){res.status(413).json({message:'The request is too large.'});return}
 console.error(err);
 res.status(500).json({message:'Something went wrong on the server.'});
};

