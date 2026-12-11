import type {RequestHandler} from 'express';

/** One line per request: method, path, status and duration. */
export const requestLogger:RequestHandler=(req,res,next)=>{
 const start=process.hrtime.bigint();
 res.on('finish',()=>{const ms=Number(process.hrtime.bigint()-start)/1e6;console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${ms.toFixed(1)}ms`)});
 next();
};
