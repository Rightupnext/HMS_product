import { z } from 'zod';

export const categorySchema=z.enum(['consultation','investigation','surgery','room','procedure','medicine']);
export const statusSchema=z.enum(['Active','Inactive','Not specified']);
const date=z.string().refine(value=>/^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value,'Enter a valid YYYY-MM-DD date.');
const optionalDate=z.union([date,z.literal('')]).default('');
const money=z.number().int('Amounts must be integer paise.').min(0).max(99999999900);
const identity={code:z.string().trim().min(1).max(60).regex(/^[A-Za-z0-9][A-Za-z0-9._-]*$/,'Codes may contain letters, numbers, dots, underscores and hyphens.'),name:z.string().trim().min(1).max(180)};
const revision=z.number().int().positive();
const priceFields={...identity,category:categorySchema,serviceType:z.string().trim().max(100).default(''),department:z.string().trim().max(100).default(''),specialty:z.string().trim().max(150).default(''),unit:z.string().trim().max(40).default(''),amountPaise:money,effectiveFrom:optionalDate,effectiveTo:optionalDate,status:statusSchema};
const packageFields={...identity,serviceIds:z.array(z.string().uuid()).min(1).max(250).refine(ids=>new Set(ids).size===ids.length,'A service may only be included once.'),pricePaise:money,validFrom:date,validTo:date,status:statusSchema};
const discountFields={...identity,category:categorySchema,percentage:z.number().positive().max(100).refine(value=>Math.abs(value*100-Math.round(value*100))<1e-8,'Use up to two decimal places.'),validFrom:date,validTo:date,status:statusSchema};
function checkPrice(input:{category:string;serviceType:string;effectiveFrom:string;effectiveTo:string},context:z.RefinementCtx){
  if(input.category==='consultation'&&!input.serviceType)context.addIssue({code:'custom',path:['serviceType'],message:'Consultation type is required.'});
  if(input.effectiveTo&&(!input.effectiveFrom||input.effectiveTo<input.effectiveFrom))context.addIssue({code:'custom',path:['effectiveTo'],message:'End date must be on or after the start date.'});
}
function checkValidity(input:{validFrom:string;validTo:string},context:z.RefinementCtx){if(input.validTo<input.validFrom)context.addIssue({code:'custom',path:['validTo'],message:'End date must be on or after the start date.'});}
export const createPriceSchema=z.object(priceFields).strict().superRefine(checkPrice);
export const updatePriceSchema=z.object({...priceFields,revision}).strict().superRefine(checkPrice);
export const createPackageSchema=z.object(packageFields).strict().superRefine(checkValidity);
export const updatePackageSchema=z.object({...packageFields,revision}).strict().superRefine(checkValidity);
export const createDiscountSchema=z.object(discountFields).strict().superRefine(checkValidity);
export const updateDiscountSchema=z.object({...discountFields,revision}).strict().superRefine(checkValidity);
export type PriceInput=z.infer<typeof createPriceSchema>;
export type PackageInput=z.infer<typeof createPackageSchema>;
export type DiscountInput=z.infer<typeof createDiscountSchema>;
export const idSchema=z.string().uuid();
export const listQuerySchema=z.object({search:z.string().trim().max(180).optional(),category:categorySchema.optional(),status:statusSchema.optional()}).strict();
