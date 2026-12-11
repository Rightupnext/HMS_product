import {Router} from 'express';
import {z} from 'zod';
import {prisma} from '../Database/prisma.js';
import {HttpError} from '../Utilities/HttpError.js';

const kind='ot-workspace';
const text=z.string().trim().max(2000);
const caseSchema=z.object({
 id:z.string().trim().min(1).max(60),patient:text,patientNo:text,procedure:text,
 surgeon:text,theatre:text,date:text,time:text,status:z.enum(['Scheduled','In Progress','Completed','Cancelled']),
 stage:z.enum(['Booking','Pre-Op','Surgery','Post-Op','Closed']),
 anesthesia:text,priority:text,team:z.record(text),checklist:z.record(text),
 notes:z.record(z.union([text,z.record(text)])),recovery:z.record(text),handover:z.record(text),
 updatedAt:z.string().max(50),
});
const stateSchema=z.object({cases:z.array(caseSchema).max(2000),theatres:z.array(z.object({id:z.string().max(20),status:z.enum(['Available','Occupied','Unavailable','Maintenance']),notes:text})).max(30),fumigations:z.array(z.object({id:z.string().max(60),theatre:z.string().max(20),date:text,status:text,notes:text})).max(1000)});
const empty={cases:[],theatres:Array.from({length:6},(_,i)=>({id:`OT-${String(i+1).padStart(2,'0')}`,status:'Available' as const,notes:''})),fumigations:[]};

export function otRoutes(){
 const r=Router();
 r.use((_req,res,next)=>{if(res.locals.account.role!=='ot')throw new HttpError(403,'Operation theatre access is required.');next()});
 r.get('/state',async(_req,res)=>{const row=await prisma.clinicalDataset.findUnique({where:{kind}});res.set('Cache-Control','no-store').json({revision:row?.revision??0,state:row?.payload??empty})});
 r.put('/state',async(req,res)=>{
  const input=z.object({revision:z.number().int().min(0),state:stateSchema,action:z.string().trim().min(1).max(30)}).parse(req.body);
  const saved=await prisma.$transaction(async tx=>{
   let updated=await tx.clinicalDataset.updateMany({where:{kind,revision:input.revision},data:{revision:{increment:1},payload:input.state}});
   if(!updated.count&&input.revision===0){try{await tx.clinicalDataset.create({data:{kind,revision:1,payload:input.state}});updated={count:1}}catch{/* Another writer created the dataset. */}}
   if(!updated.count)throw new HttpError(409,'OT data changed in another session. Reload and review before saving.');
   await tx.clinicalAudit.create({data:{kind,revision:input.revision+1,actorId:res.locals.account.id,action:input.action,payload:{caseIds:input.state.cases.map(item=>item.id),count:input.state.cases.length}}});
   return {revision:input.revision+1,state:input.state};
  });
  res.json(saved);
 });
 return r;
}
