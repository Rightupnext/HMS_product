import type {Request} from 'express';
import type {ZodTypeAny,z} from 'zod';

/** Treat JSON nulls (empty form fields) as "not provided" before validation. */
function stripNulls(v:unknown):unknown{
 if(Array.isArray(v))return v.map(stripNulls);
 if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).filter(([,x])=>x!==null).map(([k,x])=>[k,stripNulls(x)]));
 return v;
}

/** Parse and validate request input; throws ZodError (handled as 400) on failure. */
export const parseBody=<S extends ZodTypeAny>(schema:S,req:Request):z.infer<S>=>schema.parse(stripNulls(req.body??{}));
export const parseQuery=<S extends ZodTypeAny>(schema:S,req:Request):z.infer<S>=>schema.parse(req.query);
