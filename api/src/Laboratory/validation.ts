import { z } from 'zod';
export const LAB_REVIEW_CHECKS=[
  'Patient and investigation details verified','Result values checked against source records',
  'Units and reference ranges checked','Missing or abnormal values reviewed','Report draft and summary reviewed',
] as const;
export const labId=z.string().min(1).max(80).regex(/^[A-Za-z0-9._:-]+$/);
export const calendarDate=z.string().refine(value=>/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value,'Enter a valid YYYY-MM-DD date.');
export const revision=z.number().int().positive();
const requestFields={patientId:z.string().trim().min(1).max(30),encounterId:z.string().trim().max(80).default(''),testId:z.string().trim().max(80).default(''),investigation:z.string().trim().min(1).max(180),sample:z.string().trim().min(1).max(100),doctor:z.string().trim().min(1).max(120),source:z.enum(['DOCTOR','NURSE']),documentDate:calendarDate,testDate:calendarDate,testTime:z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),indication:z.string().trim().max(4000).default(''),notes:z.string().trim().max(4000).default(''),priority:z.enum(['Routine','Urgent']).default('Routine')};
const checkRequest=(input:{documentDate:string;testDate:string},context:z.RefinementCtx)=>{if(input.testDate<input.documentDate)context.addIssue({code:'custom',path:['testDate'],message:'Test date cannot precede the request document date.'});};
export const createRequestSchema=z.object(requestFields).strict().superRefine(checkRequest);
export const updateRequestSchema=z.object({...requestFields,revision}).strict().superRefine(checkRequest);
export type RequestInput=z.infer<typeof createRequestSchema>;
const values=z.array(z.object({parameter:z.string().trim().min(1).max(180),value:z.string().trim().min(1).max(500),unit:z.string().trim().max(60),reference:z.string().trim().max(150)}).strict()).min(1).max(200).refine(rows=>new Set(rows.map(row=>row.parameter.toLowerCase())).size===rows.length,'Result parameter names must be unique.');
const previous=z.object({patientId:z.string().min(1).max(30),investigation:z.string().trim().min(1).max(180),doctor:z.string().trim().min(1).max(120),date:calendarDate,sample:z.string().trim().min(1).max(100),reason:z.string().trim().min(1).max(1500)}).strict().optional();
const resultFields={date:calendarDate,values,remark:z.string().trim().max(1500).default(''),notes:z.string().trim().max(4000).default(''),resultChecked:z.boolean(),previous};
export const createResultSchema=z.object({...resultFields,requestRevision:revision}).strict();
export const updateResultSchema=z.object({...resultFields,revision}).strict();
export type ResultInput=z.infer<typeof createResultSchema>;
export const collectSchema=z.object({revision}).strict();
export const transitionSchema=z.object({revision,action:z.enum(['submit','verify','approve','correct']),remarks:z.string().trim().max(2000).default(''),checks:z.array(z.enum(LAB_REVIEW_CHECKS)).max(5).refine(v=>new Set(v).size===v.length,'Review checks must be unique.').default([])}).strict();
export const conversationSchema=z.object({reportId:labId,reference:z.string().trim().min(1).max(180)}).strict();
export const messageSchema=z.object({action:z.enum(['analyse','compare','draft','history']),text:z.string().trim().min(1).max(2000)}).strict();
export const attachmentSchema=z.object({reportId:labId,name:z.string().trim().min(1).max(200).refine(value=>!/[\x00-\x1f\x7f/\\]/.test(value),'Use a plain file name.'),mime:z.enum(['application/pdf','text/plain','text/csv'])}).strict();
export const emptyBody=z.object({}).strict();
export const listSchema=z.object({search:z.string().max(180).optional(),status:z.string().max(30).optional(),priority:z.enum(['Routine','Urgent']).optional(),patientId:z.string().max(30).optional(),from:calendarDate.optional(),to:calendarDate.optional()}).strict().refine(q=>!q.from||!q.to||q.to>=q.from,'End date must be on or after start date.');
