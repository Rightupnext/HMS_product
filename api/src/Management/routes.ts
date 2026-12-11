import {Router} from 'express';
import {HttpError} from '../Utilities/HttpError.js';
import {assertGrant} from '../Auth/permissions.js';
import {readOperationalDataset} from '../SuperAdmin/operations.js';

export const managementSources=['visits','admissions','beds','followups','investigations','bills','payments','pharmacyStock','pharmacySales','store','departments'] as const;
export function managementRoutes(){
 const r=Router();
 r.use((_req,res,next)=>{if(!['management','super-admin'].includes(res.locals.account.role))throw new HttpError(403,'Management access is required.');next()});
 r.get('/datasets/:source',async(req,res)=>{
  const source=String(req.params.source);
  if(!(managementSources as readonly string[]).includes(source))throw new HttpError(404,'Unknown management report source.');
  const result=await readOperationalDataset(source);
  // Oversight reports do not need contact data, clinical notes or report values.
  const clean=(value:any):any=>Array.isArray(value)?value.map(clean):value&&typeof value==='object'&&!(value instanceof Date)?Object.fromEntries(Object.entries(value).filter(([k])=>!['mobile','phone','email','address','bloodGroup','referralName','values','notes','passwordHash','settings','report','advice','details','indication','dischargeSummary'].includes(k)).map(([k,v])=>[k,clean(v)])):value;
  res.set('Cache-Control','no-store').json({...result,rows:JSON.parse(JSON.stringify(result.rows)).map(clean)});
 });
 r.post('/output-authorize',(req,res)=>{const action=req.body?.action;if(!['Print','Export'].includes(action))throw new HttpError(400,'Select a valid report output.');assertGrant(res,'Reports & Analytics',action);res.sendStatus(204)});
 r.use((_req,_res)=>{throw new HttpError(405,'Management reports are read-only.')});
 return r;
}
