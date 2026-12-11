import {Router} from 'express';
import {prisma} from '../Database/prisma.js';
import {HttpError} from '../Utilities/HttpError.js';

// These administration views deliberately have no mutation routes. Each source
// uses an explicit allowlist; account credentials and attachment bytes stay out.
const take=2001;
const patient={id:true,patientNo:true,firstName:true,lastName:true,ageYears:true,gender:true,mobile:true,bloodGroup:true,registrationType:true,referralType:true,referralName:true,createdAt:true};
const sources:Record<string,()=>Promise<unknown[]>>={
 patients:()=>prisma.patient.findMany({select:patient,orderBy:{createdAt:'desc'},take}),
 visits:()=>prisma.opVisit.findMany({include:{patient:{select:patient},consultant:{select:{name:true}},department:{select:{name:true}}},orderBy:{createdAt:'desc'},take}),
 appointments:()=>prisma.appointment.findMany({include:{patient:{select:patient},doctor:{select:{name:true,department:{select:{name:true}}}}},orderBy:{createdAt:'desc'},take}),
 admissions:()=>prisma.ipAdmission.findMany({include:{patient:{select:patient},doctor:{select:{name:true,department:{select:{name:true}}}},bed:{include:{room:{include:{ward:true}}}}},orderBy:{createdAt:'desc'},take}),
 beds:()=>prisma.bed.findMany({include:{room:{include:{ward:true}},admissions:{where:{status:{in:['ADMITTED','CRITICAL']}},select:{admissionNo:true,patientId:true},take:1}},orderBy:{code:'asc'},take}),
 wards:()=>prisma.ward.findMany({include:{rooms:{include:{beds:{select:{code:true,isActive:true}}}}},orderBy:{code:'asc'},take}),
 transfers:()=>prisma.bedTransfer.findMany({include:{admission:{include:{patient:{select:patient}}},fromBed:{select:{code:true}},toBed:{select:{code:true}}},orderBy:{transferredAt:'desc'},take}),
 followups:()=>prisma.followUp.findMany({include:{patient:{select:patient},doctor:{select:{name:true,department:{select:{name:true}}}}},orderBy:{createdAt:'desc'},take}),
 nursing:()=>prisma.nursingRecord.findMany({orderBy:{createdAt:'desc'},take}),
 investigations:()=>prisma.labRequest.findMany({include:{report:{include:{values:true}}},orderBy:{requestedAt:'desc'},take}),
 bills:()=>prisma.bill.findMany({include:{payments:true,refunds:true},orderBy:{createdAt:'desc'},take}),
 payments:()=>prisma.billPayment.findMany({include:{bill:{select:{patientId:true,patientName:true,billNo:true}}},orderBy:{paymentDate:'desc'},take}),
 fees:()=>prisma.opVisitFee.findMany({include:{earnedDoctor:{select:{name:true}},opVisit:{select:{visitNo:true,patientId:true}}},orderBy:{createdAt:'desc'},take}),
 dayClose:()=>prisma.billingDayClose.findMany({orderBy:{closeDate:'desc'},take}),
 pharmacyStock:()=>prisma.pharmacyBatch.findMany({include:{medicine:{select:{name:true,code:true,data:true}}},orderBy:{expiry:'asc'},take}),
 pharmacyPurchases:async()=>{
  const [pharmacy,store]=await Promise.all([prisma.pharmacyPurchase.findMany({include:{supplier:{select:{name:true}}},orderBy:{createdAt:'desc'},take}),prisma.csPurchaseOrder.findMany({include:{vendor:{select:{name:true}},items:true},orderBy:{createdAt:'desc'},take})]);
  return [...pharmacy.map(r=>({...r,scope:'Pharmacy'})),...store.map(r=>({...r,number:r.poNo,supplierName:r.vendor.name,scope:'Central store'}))].sort((a,b)=>b.createdAt.getTime()-a.createdAt.getTime());
 },
 grn:async()=>{const [pharmacy,store]=await Promise.all([prisma.pharmacyGoodsReceipt.findMany({orderBy:{createdAt:'desc'},take}),prisma.csGrn.findMany({include:{lines:true},orderBy:{createdAt:'desc'},take})]);return [...pharmacy.map(r=>({...r,scope:'Pharmacy'})),...store.map(r=>({...r,number:r.grnNo,purchaseId:r.poId,confirmedAt:r.postedAt,scope:'Central store'}))].sort((a,b)=>b.createdAt.getTime()-a.createdAt.getTime())},
 pharmacySales:()=>prisma.pharmacyOperation.findMany({where:{kind:'sale'},orderBy:{createdAt:'desc'},take}),
 movements:async()=>{const [pharmacy,store]=await Promise.all([prisma.pharmacyStockMovement.findMany({orderBy:{createdAt:'desc'},take}),prisma.csMovement.findMany({orderBy:{createdAt:'desc'},take})]);return [...pharmacy.map(r=>({...r,scope:'Pharmacy'})),...store.map(r=>({...r,number:r.movementNo,movement:r.type,medicineId:r.itemId,quantity:r.qtyIn||-r.qtyOut,scope:'Central store'}))].sort((a,b)=>b.createdAt.getTime()-a.createdAt.getTime())},
 store:()=>prisma.csBatch.findMany({include:{item:{select:{name:true,code:true,category:true,unit:true,reorderLevel:true}}},orderBy:{createdAt:'desc'},take}),
 departments:()=>prisma.department.findMany({orderBy:{name:'asc'},take}),
 audit:async()=>{
  const [admin,clinical]=await Promise.all([prisma.adminRecord.findMany({where:{kind:'audit'},orderBy:{updatedAt:'desc'},take:1000}),prisma.clinicalAudit.findMany({select:{id:true,kind:true,revision:true,actorId:true,action:true,createdAt:true},orderBy:{createdAt:'desc'},take:1000})]);
  return [...admin,...clinical];
 },
};
const clinical:Record<string,string>={consultations:'visits',prescriptions:'prescriptions',wardClinical:'ward-records',approvals:'ai-drafts',ot:'ot-workspace'};
export async function readOperationalDataset(key:string){let rows:unknown[];
  if(clinical[key]){const record=await prisma.clinicalDataset.findUnique({where:{kind:clinical[key]}});const payload=record?.payload;
   rows=Array.isArray(payload)?payload:payload&&typeof payload==='object'?Object.entries(payload).flatMap(([section,value])=>Array.isArray(value)?value.map(v=>({...v as object,section})):[]):[];
  }else if(sources[key])rows=await sources[key]();else throw new HttpError(404,'Unknown administration data source.');
  return {rows:rows.slice(0,2000),limited:rows.length>2000,limit:2000,generatedAt:new Date().toISOString()};
}
export function adminOperations(){const r=Router();
 r.get('/datasets/:source',async(req,res)=>{
  res.set('Cache-Control','no-store').json(await readOperationalDataset(String(req.params.source)));
 });return r;
}
