import {Router} from 'express';
import {z} from 'zod';
import {prisma,type Prisma} from '../Database/prisma.js';
import {HttpError} from '../Utilities/HttpError.js';
import {nextValue,pad} from '../Utilities/NumberSequence.js';
import {toDbDate,fromDbDate,hospitalToday,hospitalNow} from '../Utilities/dates.js';

const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function formatDisplayDate(d:Date):string{
  const day=String(d.getUTCDate()).padStart(2,'0');
  const month=MONTHS[d.getUTCMonth()]||'';
  const year=d.getUTCFullYear();
  return `${day}-${month}-${year}`;
}

function parseInputDate(raw?:string):Date{
  if(!raw)return toDbDate(hospitalToday());
  if(/^\d{4}-\d{2}-\d{2}/.test(raw))return toDbDate(raw);
  const match=raw.match(/^(\d{1,2})[- ]([A-Za-z]{3})[- ](\d{4})/);
  if(match){
    const idx=MONTHS.findIndex(m=>m.toLowerCase()===match[2].toLowerCase());
    if(idx>=0){
      return new Date(Date.UTC(Number(match[3]),idx,Number(match[1])));
    }
  }
  const parsed=new Date(raw);
  if(isNaN(parsed.getTime()))throw HttpError.badRequest(`Invalid date: ${raw}`);
  return parsed;
}

/** Instant at which the current hospital day began (payment timestamps are real instants, not wall-clock). */
function hospitalDayStart():Date{
  const offsetMs=Math.round((hospitalNow().getTime()-Date.now())/60000)*60000;
  return new Date(toDbDate(hospitalToday()).getTime()-offsetMs);
}

const text=(max:number)=>z.string().trim().max(max);
const requiredText=(max:number,label:string)=>z.string().trim().min(1,`${label} is required`).max(max);
const blankToNull=(v?:string|null)=>v&&v.trim()&&v.trim()!=='—'?v.trim():null;

type BillRow=Prisma.BillGetPayload<{}>;
function billView(b:BillRow){
  return {
    id:b.billNo,
    date:formatDisplayDate(b.billDate),
    type:b.type,
    patientId:b.patientId,
    patient:b.patientName,
    patientType:b.patientType??'',
    opIpNumber:b.opIpNumber??'',
    doctor:b.doctorName??'—',
    grade:b.grade??'',
    referredBy:b.referredBy??'',
    paymentCategory:b.paymentCategory??'',
    insurance:b.insurance,
    insuranceType:b.insuranceType??'—',
    gross:Number(b.gross),
    discount:Number(b.discount),
    net:Number(b.net),
    paid:Number(b.paid),
    status:b.status,
    items:b.items,
    notes:b.notes??'',
  };
}

type CreditRow=Prisma.CreditBillGetPayload<{}>;
function creditStatus(c:CreditRow){
  const balance=Number(c.approved)-Number(c.settled);
  if(balance<=0)return 'Settled';
  if(c.dueDate&&c.dueDate<toDbDate(hospitalToday())&&c.status==='Active')return 'Overdue';
  return c.status;
}
function creditView(c:CreditRow){
  return {
    creditId:c.creditId,
    billId:c.billId,
    patient:c.patientName,
    patientId:c.patientId,
    type:c.type,
    approved:Number(c.approved),
    settled:Number(c.settled),
    status:creditStatus(c),
    dueDate:c.dueDate?formatDisplayDate(c.dueDate):'—',
    requestDate:c.requestDate?formatDisplayDate(c.requestDate):'—',
    category:c.category??'',
    terms:c.terms??'',
    payer:c.payer??'',
    payerDetails:c.payerDetails??'',
    opIpNumber:c.opIpNumber??'',
    reason:c.reason??'',
    justification:c.justification??'',
  };
}

async function findBill(db:Prisma.TransactionClient|typeof prisma,id:string){
  const bill=await db.bill.findFirst({where:{OR:[{id},{billNo:id}]}});
  if(!bill)throw HttpError.notFound(`Bill ${id}`);
  return bill;
}

/**
 * Separate Billing Management Router.
 * Handles bills, payments, refund requests, credit bills, day-end collection, and reporting.
 */
export function billingRoutes(){
  const r=Router();

  // Role check: billing or front-office
  r.use((_req,res,next)=>{
    const role=res.locals.account?.role;
    if(!role||!['billing','front-office','doctor'].includes(role)){
      throw new HttpError(403,'Billing or front-office access is required.');
    }
    next();
  });

  const staffName=(res:{locals:any})=>res.locals.account?.name||'Billing Staff';

  // ─── 0. Lookups for bill entry (registered patients, doctors, priced services) ──
  r.get('/lookups',async(_req,res)=>{
    const [patients,doctors,prices]=await Promise.all([
      prisma.patient.findMany({
        orderBy:{createdAt:'desc'},
        take:1000,
        select:{
          patientNo:true,salutation:true,firstName:true,lastName:true,insurance:true,referralName:true,
          admissions:{where:{status:{in:['ADMITTED','CRITICAL']}},orderBy:{admittedAt:'desc'},take:1,select:{admissionNo:true,doctor:{select:{name:true}}}},
          opVisits:{orderBy:{visitDate:'desc'},take:1,select:{visitNo:true,grade:true,referredBy:true,consultant:{select:{name:true}}}},
        },
      }),
      prisma.doctor.findMany({where:{isActive:true},orderBy:{name:'asc'},select:{name:true}}),
      prisma.pricingPrice.findMany({where:{status:'Active'},orderBy:{name:'asc'},select:{code:true,name:true,category:true,amountPaise:true}}),
    ]);

    res.json({
      patients:patients.map(p=>{
        const admission=p.admissions[0];
        const visit=p.opVisits[0];
        return {
          id:p.patientNo,
          name:[p.salutation,p.firstName,p.lastName].filter(Boolean).join(' '),
          type:admission?'Inpatient':'Outpatient',
          opIpNumber:admission?.admissionNo??visit?.visitNo??'',
          doctor:admission?.doctor?.name??visit?.consultant?.name??'',
          grade:visit?.grade??'',
          referredBy:visit?.referredBy??p.referralName??'',
          insurance:p.insurance??'',
        };
      }),
      doctors:doctors.map(d=>d.name),
      services:prices.map(p=>({code:p.code,name:p.name,category:p.category,rate:Number(p.amountPaise)/100})),
    });
  });

  // ─── 1. Bills List & Search ──────────────────────────────────────────────────
  r.get('/bills',async(req,res)=>{
    const q=typeof req.query.query==='string'?req.query.query.toLowerCase():'';
    const status=typeof req.query.status==='string'&&req.query.status!=='All'?req.query.status:undefined;
    const type=typeof req.query.type==='string'&&req.query.type!=='All'?req.query.type:undefined;

    const rows=await prisma.bill.findMany({
      where:{
        ...(status?{status}:{}),
        ...(type?{type}:{}),
      },
      orderBy:{createdAt:'desc'},
      take:500,
    });

    res.json(rows
      .filter(b=>!q||[b.billNo,b.patientName,b.patientId].some(v=>v.toLowerCase().includes(q)))
      .map(billView));
  });

  // ─── 2. Single Bill Details ──────────────────────────────────────────────────
  r.get('/bills/:id',async(req,res)=>{
    const bill=await prisma.bill.findFirst({
      where:{OR:[{id:req.params.id},{billNo:req.params.id}]},
      include:{payments:{orderBy:{paymentDate:'desc'}},refunds:true},
    });
    if(!bill)throw HttpError.notFound(`Bill ${req.params.id}`);

    res.json({
      ...billView(bill),updatedAt:bill.updatedAt.toISOString(),
      payments:bill.payments.map(p=>({
        id:p.id,
        receiptNo:p.receiptNo,
        amount:Number(p.amount),
        mode:p.paymentMode,
        date:formatDisplayDate(p.paymentDate),
        reference:p.reference,
        remarks:p.remarks,
        receivedBy:p.receivedBy,
      })),
      refunds:bill.refunds.map(ref=>({
        id:ref.refundNo,
        amount:Number(ref.amount),
        status:ref.status,
        reason:ref.reason,
        date:formatDisplayDate(ref.requestedAt),
      })),
    });
  });

  // ─── 3. Create Bill ──────────────────────────────────────────────────────────
  r.post('/bills',async(req,res)=>{
    const schema=z.object({
      type:requiredText(40,'Billing type'),
      date:requiredText(30,'Bill date'),
      patientType:requiredText(20,'Patient type'),
      patientId:requiredText(30,'Patient ID'),
      patientName:requiredText(120,'Patient name'),
      opIpNumber:text(30).optional(),
      doctorName:text(120).optional(),
      grade:text(20).optional(),
      referredBy:text(120).optional(),
      paymentCategory:text(40).optional(),
      notes:text(2000).optional(),
      insurance:z.boolean().default(false),
      insuranceType:text(60).optional(),
      items:z.array(z.object({
        name:requiredText(180,'Item name'),
        qty:z.number().positive(),
        rate:z.number().min(0),
        discount:z.number().min(0).default(0),
        earningDoctor:text(120).optional(),
        earningDoctorAmount:z.number().min(0).optional(),
      })).min(1,'Add at least one bill item'),
    }).superRefine((b,ctx)=>{
      if(b.insurance&&!blankToNull(b.insuranceType))ctx.addIssue({code:'custom',path:['insuranceType'],message:'Insurance type is required when insurance is applicable'});
      b.items.forEach((i,n)=>{if(i.discount>i.qty*i.rate)ctx.addIssue({code:'custom',path:['items',n,'discount'],message:`Discount on "${i.name}" exceeds its amount`})});
    });

    const body=schema.parse(req.body);
    const gross=body.items.reduce((s,i)=>s+i.qty*i.rate,0);
    const discount=body.items.reduce((s,i)=>s+i.discount,0);
    const net=Math.max(0,gross-discount);

    const created=await prisma.$transaction(async tx=>{
      const seq=await nextValue(tx,'BILL:26',1030);
      const billNo=`BIL-${pad(seq,4)}`;

      return tx.bill.create({
        data:{
          id:billNo,
          billNo,
          billDate:parseInputDate(body.date),
          type:body.type,
          patientId:body.patientId,
          patientName:body.patientName,
          patientType:body.patientType,
          opIpNumber:blankToNull(body.opIpNumber),
          doctorName:blankToNull(body.doctorName),
          grade:blankToNull(body.grade),
          referredBy:blankToNull(body.referredBy),
          paymentCategory:blankToNull(body.paymentCategory),
          notes:blankToNull(body.notes),
          insurance:body.insurance,
          insuranceType:body.insurance?blankToNull(body.insuranceType):null,
          gross,
          discount,
          net,
          paid:0,
          status:net===0?'Paid':'Pending',
          items:body.items,
          createdBy:staffName(res),
        }
      });
    });

    res.status(201).json(billView(created));
  });

  // ─── 4. Collect Payment on Bill ──────────────────────────────────────────────
  // Preserve posted invoices and receipts. Delete is an audited cancellation, never an erasure.
  r.patch('/bills/:id',async(req,res)=>{const x=z.object({updatedAt:z.string(),notes:text(2000),items:z.array(z.object({name:requiredText(180,'Item'),qty:z.number().positive().max(100000),rate:z.number().min(0).max(10000000),discount:z.number().min(0).default(0)})).min(1).max(200)}).parse(req.body);const saved=await prisma.$transaction(async tx=>{await tx.$queryRaw`SELECT id FROM bills WHERE id = ${req.params.id} FOR UPDATE`;const b=await tx.bill.findUnique({where:{id:req.params.id},include:{payments:true,refunds:true}});if(!b)throw HttpError.notFound('Bill');if(b.updatedAt.toISOString()!==x.updatedAt)throw HttpError.conflict('Bill changed. Refresh before editing.');if(b.status==='Cancelled'||Number(b.paid)>0||b.payments.length||b.refunds.length)throw HttpError.conflict('Posted bills with payments/refunds cannot be edited. Use an adjustment/refund workflow.');if(x.items.some(i=>i.discount>i.qty*i.rate))throw HttpError.badRequest('Discount exceeds the item amount.');const gross=x.items.reduce((n,i)=>n+i.qty*i.rate,0),discount=x.items.reduce((n,i)=>n+i.discount,0);if(!Number.isFinite(gross)||gross>9999999999)throw HttpError.badRequest('Invalid bill total.');const net=Math.round((gross-discount)*100)/100;const result=await tx.bill.update({where:{id:b.id},data:{items:x.items,gross,discount,net,status:net===0?'Paid':'Pending',notes:x.notes}});await tx.clinicalAudit.create({data:{kind:'billing',revision:0,actorId:res.locals.account.id,action:'EDIT_UNPAID_BILL',payload:{billId:b.id,before:b.items,after:x.items}}});return result});res.json({...billView(saved),updatedAt:saved.updatedAt.toISOString()})});
  r.delete('/bills/:id',async(req,res)=>{const x=z.object({reason:requiredText(500,'Cancellation reason')}).parse(req.body);await prisma.$transaction(async tx=>{await tx.$queryRaw`SELECT id FROM bills WHERE id = ${req.params.id} FOR UPDATE`;const b=await tx.bill.findUnique({where:{id:req.params.id},include:{payments:true,refunds:true}});if(!b)throw HttpError.notFound('Bill');if(Number(b.paid)>0||b.payments.length||b.refunds.length||b.status==='Cancelled')throw HttpError.conflict('Paid, refunded or cancelled bills cannot be deleted.');await tx.bill.update({where:{id:b.id},data:{status:'Cancelled',notes:[b.notes,'Cancelled: '+x.reason].filter(Boolean).join('\n')}});await tx.clinicalAudit.create({data:{kind:'billing',revision:0,actorId:res.locals.account.id,action:'CANCEL_BILL',payload:{billId:b.id,reason:x.reason}}})});res.status(204).end()});
  r.post('/bills/:id/payments',async(req,res)=>{
    const schema=z.object({
      amount:z.number().positive('Payment amount must be greater than zero'),
      mode:requiredText(30,'Payment mode'),
      reference:text(100).optional(),
      remarks:text(2000).optional(),
    }).superRefine((b,ctx)=>{
      if(b.mode!=='Cash'&&!blankToNull(b.reference))ctx.addIssue({code:'custom',path:['reference'],message:'Transaction reference is required for non-cash payments'});
    });
    const body=schema.parse(req.body);

    const result=await prisma.$transaction(async tx=>{
      await tx.$queryRaw`SELECT id FROM bills WHERE id = ${req.params.id} FOR UPDATE`;
      const bill=await findBill(tx,req.params.id);

      if(bill.status==='Cancelled')throw HttpError.conflict('Cancelled bills cannot receive payments.');
      const remaining=Number(bill.net)-Number(bill.paid);
      if(remaining<=0)throw HttpError.badRequest('This bill has already been settled in full.');
      if(body.amount>remaining)throw HttpError.badRequest(`Payment exceeds the outstanding balance of ₹${remaining}.`);

      const newPaid=Number(bill.paid)+body.amount;
      const newStatus=newPaid>=Number(bill.net)?'Paid':'Partial';

      const rSeq=await nextValue(tx,'RECEIPT:26',1040);
      const payment=await tx.billPayment.create({
        data:{
          receiptNo:`REC-${pad(rSeq,4)}`,
          billId:bill.id,
          amount:body.amount,
          paymentMode:body.mode,
          reference:blankToNull(body.reference),
          remarks:blankToNull(body.remarks),
          receivedBy:staffName(res),
        }
      });

      const updated=await tx.bill.update({
        where:{id:bill.id},
        data:{paid:newPaid,status:newStatus},
      });

      return {
        receiptNumber:payment.receiptNo,
        billId:bill.billNo,
        patientName:bill.patientName,
        patientId:bill.patientId,
        billingType:bill.type,
        amountReceived:body.amount,
        paymentMode:payment.paymentMode,
        transactionReference:payment.reference??'',
        paymentDate:formatDisplayDate(payment.paymentDate),
        netAmount:Number(bill.net),
        previouslyPaid:Number(bill.paid),
        remainingBalance:Math.max(0,Number(bill.net)-newPaid),
        status:newStatus,
        bill:billView(updated),
      };
    });

    res.status(201).json(result);
  });

  // ─── 5. Refunds List ─────────────────────────────────────────────────────────
  r.get('/refunds',async(req,res)=>{
    const q=typeof req.query.query==='string'?req.query.query.toLowerCase():'';
    const status=typeof req.query.status==='string'&&req.query.status!=='Status'&&req.query.status!=='All'?req.query.status:undefined;

    const rows=await prisma.billRefund.findMany({
      where:status?{status}:{},
      orderBy:{requestedAt:'desc'},
      take:500,
    });

    res.json(rows
      .filter(r=>!q||[r.refundNo,r.billId,r.patientName].some(v=>v.toLowerCase().includes(q)))
      .map(r=>({
        id:r.refundNo,
        date:formatDisplayDate(r.requestedAt),
        billId:r.billId,
        receiptNo:r.receiptNo??'',
        patient:r.patientName,
        amount:Number(r.amount),
        originalAmount:r.originalAmount===null?null:Number(r.originalAmount),
        originalPaymentMode:r.originalPaymentMode??'',
        reason:r.reason,
        submitTo:r.submitTo??'',
        status:r.status,
        remarks:r.remarks??'',
        reviewRemarks:r.reviewRemarks??'',
        rejectionReason:r.rejectionReason??'',
        refundMode:r.refundMode??'',
        transactionReference:r.transactionReference??'',
        processedDate:r.processedAt?formatDisplayDate(r.processedAt):'',
      })));
  });

  // ─── 6. New Refund Request ───────────────────────────────────────────────────
  r.post('/refunds',async(req,res)=>{
    const schema=z.object({
      billId:requiredText(30,'Bill number'),
      receiptNo:text(30).optional(),
      patient:requiredText(120,'Patient name'),
      originalPaymentMode:text(30).optional(),
      amount:z.number().positive('Refund amount must be greater than zero'),
      reason:requiredText(255,'Refund reason'),
      submitTo:requiredText(80,'Approver'),
      remarks:requiredText(2000,'Refund remarks'),
    });
    const body=schema.parse(req.body);

    const created=await prisma.$transaction(async tx=>{
      const bill=await findBill(tx,body.billId);
      const paid=Number(bill.paid);
      if(paid<=0)throw HttpError.badRequest(`No payment has been collected on bill ${bill.billNo}.`);

      const open=await tx.billRefund.aggregate({where:{billId:bill.id,status:{not:'Rejected'}},_sum:{amount:true}});
      const eligible=paid-Number(open._sum.amount??0);
      if(body.amount>eligible)throw HttpError.badRequest(`Refund exceeds the eligible balance of ₹${Math.max(0,eligible)} on bill ${bill.billNo}.`);

      let receiptNo=blankToNull(body.receiptNo);
      if(receiptNo){
        const receipt=await tx.billPayment.findFirst({where:{receiptNo,billId:bill.id}});
        if(!receipt)throw HttpError.badRequest(`Receipt ${receiptNo} does not belong to bill ${bill.billNo}.`);
      }else{
        receiptNo=(await tx.billPayment.findFirst({where:{billId:bill.id},orderBy:{paymentDate:'desc'}}))?.receiptNo??null;
      }

      const refSeq=await nextValue(tx,'REFUND:26',1010);
      const refundNo=`REF-${pad(refSeq,4)}`;

      return tx.billRefund.create({
        data:{
          id:refundNo,
          refundNo,
          billId:bill.id,
          receiptNo,
          patientName:body.patient,
          originalPaymentMode:blankToNull(body.originalPaymentMode),
          originalAmount:paid,
          amount:body.amount,
          reason:body.reason,
          submitTo:body.submitTo,
          remarks:body.remarks,
          status:'Pending Approval',
        }
      });
    });

    res.status(201).json({
      id:created.refundNo,
      date:formatDisplayDate(created.requestedAt),
      billId:created.billId,
      receiptNo:created.receiptNo??'',
      patient:created.patientName,
      amount:Number(created.amount),
      reason:created.reason,
      status:created.status,
    });
  });

  // ─── 7. Review Refund Request (Approve / Reject) ─────────────────────────────
  r.patch('/refunds/:id/status',async(req,res)=>{
    const schema=z.object({
      status:z.enum(['Approved','Rejected']),
      remarks:text(2000).optional(),
      rejectionReason:text(2000).optional(),
    }).superRefine((b,ctx)=>{
      if(b.status==='Rejected'&&!blankToNull(b.rejectionReason))ctx.addIssue({code:'custom',path:['rejectionReason'],message:'Rejection reason is required'});
    });
    const body=schema.parse(req.body);

    const refund=await prisma.billRefund.findFirst({
      where:{OR:[{id:req.params.id},{refundNo:req.params.id}]},
    });
    if(!refund)throw HttpError.notFound(`Refund ${req.params.id}`);
    if(refund.status!=='Pending Approval')throw HttpError.badRequest(`Refund ${refund.refundNo} is already ${refund.status.toLowerCase()}.`);

    const updated=await prisma.billRefund.update({
      where:{id:refund.id},
      data:{
        status:body.status,
        reviewRemarks:blankToNull(body.remarks),
        rejectionReason:body.status==='Rejected'?blankToNull(body.rejectionReason):null,
      }
    });

    res.json({
      id:updated.refundNo,
      status:updated.status,
      reviewRemarks:updated.reviewRemarks??'',
      rejectionReason:updated.rejectionReason??'',
    });
  });

  // ─── 8. Process Approved Refund ──────────────────────────────────────────────
  r.post('/refunds/:id/process',async(req,res)=>{
    const schema=z.object({
      refundMode:requiredText(30,'Refund mode'),
      reference:requiredText(100,'Transaction reference'),
    });
    const body=schema.parse(req.body);

    const refund=await prisma.billRefund.findFirst({
      where:{OR:[{id:req.params.id},{refundNo:req.params.id}]},
    });
    if(!refund)throw HttpError.notFound(`Refund ${req.params.id}`);
    if(refund.status!=='Approved')throw HttpError.badRequest('Only approved refunds can be processed.');

    const updated=await prisma.billRefund.update({
      where:{id:refund.id},
      data:{
        status:'Completed',
        refundMode:body.refundMode,
        transactionReference:body.reference,
        processedAt:new Date(),
      }
    });

    res.json({
      id:updated.refundNo,
      billId:updated.billId,
      receiptNo:updated.receiptNo??'',
      patient:updated.patientName,
      amount:Number(updated.amount),
      reason:updated.reason,
      refundMode:updated.refundMode??'',
      transactionReference:updated.transactionReference??'',
      status:updated.status,
      date:formatDisplayDate(updated.requestedAt),
      processedDate:formatDisplayDate(updated.processedAt??new Date()),
    });
  });

  // ─── 9. Credit & Outstanding Accounts ────────────────────────────────────────
  r.get('/credit-accounts',async(_req,res)=>{
    const bills=await prisma.bill.findMany({
      where:{status:{in:['Pending','Partial']}},
      orderBy:{createdAt:'desc'},
    });
    const today=toDbDate(hospitalToday());

    res.json(bills.map(b=>{
      const due=new Date(b.billDate.getTime()+7*24*60*60*1000);
      return {
        id:b.billNo,
        patient:b.patientName,
        patientId:b.patientId,
        type:b.type,
        net:Number(b.net),
        paid:Number(b.paid),
        due:formatDisplayDate(due),
        status:due<today?'Overdue':Number(b.paid)>0?'Partially Paid':'Unpaid',
      };
    }));
  });

  // ─── 10. Credit Bills List ───────────────────────────────────────────────────
  r.get('/credit-bills',async(_req,res)=>{
    const rows=await prisma.creditBill.findMany({orderBy:{createdAt:'desc'}});
    res.json(rows.map(creditView));
  });

  // ─── 11. New Credit Request ──────────────────────────────────────────────────
  r.post('/credit-bills',async(req,res)=>{
    const schema=z.object({
      billId:requiredText(30,'Bill number'),
      opIpNumber:text(30).optional(),
      requestDate:requiredText(30,'Request date'),
      category:requiredText(40,'Credit category'),
      amount:z.number().positive('Credit amount must be greater than zero'),
      dueDate:requiredText(30,'Payment due date'),
      terms:requiredText(40,'Payment terms'),
      payer:requiredText(40,'Responsible payer'),
      payerDetails:text(255).optional(),
      reason:requiredText(255,'Reason'),
      justification:requiredText(2000,'Justification'),
    }).superRefine((b,ctx)=>{
      if(b.payer!=='Patient'&&!blankToNull(b.payerDetails))ctx.addIssue({code:'custom',path:['payerDetails'],message:'Payer contact details are required when the payer is not the patient'});
    });
    const body=schema.parse(req.body);

    const created=await prisma.$transaction(async tx=>{
      const bill=await findBill(tx,body.billId);
      const outstanding=Number(bill.net)-Number(bill.paid);
      if(outstanding<=0)throw HttpError.badRequest(`Bill ${bill.billNo} has no outstanding balance.`);
      const existing=await tx.creditBill.aggregate({where:{billId:bill.billNo,status:{not:'Settled'}},_sum:{approved:true,settled:true}});
      const available=outstanding-(Number(existing._sum.approved??0)-Number(existing._sum.settled??0));
      if(body.amount>available)throw HttpError.badRequest(`Credit exceeds the uncovered outstanding balance of ₹${Math.max(0,available)} on bill ${bill.billNo}.`);

      const requestDate=parseInputDate(body.requestDate);
      const dueDate=parseInputDate(body.dueDate);
      if(dueDate<requestDate)throw HttpError.badRequest('Payment due date cannot be before the request date.');

      const cSeq=await nextValue(tx,'CREDIT:26',1010);
      return tx.creditBill.create({
        data:{
          creditId:`CR-${pad(cSeq,4)}`,
          billId:bill.billNo,
          patientId:bill.patientId,
          patientName:bill.patientName,
          type:bill.type,
          approved:body.amount,
          settled:0,
          status:'Active',
          requestDate,
          dueDate,
          opIpNumber:blankToNull(body.opIpNumber)??bill.opIpNumber,
          category:body.category,
          terms:body.terms,
          payer:body.payer,
          payerDetails:blankToNull(body.payerDetails),
          reason:body.reason,
          justification:body.justification,
        }
      });
    });

    res.status(201).json(creditView(created));
  });

  // ─── 12. Settle Credit Bill ──────────────────────────────────────────────────
  r.post('/credit-bills/:id/settle',async(req,res)=>{
    const schema=z.object({
      amount:z.number().positive('Settlement amount must be greater than zero'),
      mode:requiredText(30,'Payment mode'),
      reference:requiredText(100,'Transaction reference'),
      remarks:text(2000).optional(),
    });
    const body=schema.parse(req.body);

    const result=await prisma.$transaction(async tx=>{
      const credit=await tx.creditBill.findFirst({
        where:{OR:[{id:req.params.id},{creditId:req.params.id}]},
      });
      if(!credit)throw HttpError.notFound(`Credit record ${req.params.id}`);

      await tx.$queryRaw`SELECT id FROM bills WHERE id = ${credit.billId} FOR UPDATE`;
      await tx.$queryRaw`SELECT id FROM credit_bills WHERE id = ${credit.id} FOR UPDATE`;
      const currentCredit=await tx.creditBill.findUniqueOrThrow({where:{id:credit.id}});
      const bill=await findBill(tx,credit.billId);
      if(bill.status==='Cancelled')throw HttpError.conflict('Cancelled bills cannot be settled.');
      if(body.amount>Number(bill.net)-Number(bill.paid))throw HttpError.conflict('Payment exceeds the bill balance. Refresh the bill and credit record.');
      const remaining=Number(currentCredit.approved)-Number(currentCredit.settled);
      if(remaining<=0)throw HttpError.badRequest('Credit balance is already settled.');
      if(body.amount>remaining)throw HttpError.badRequest(`Settlement exceeds the remaining credit balance of ₹${remaining}.`);

      const newSettled=Number(currentCredit.settled)+body.amount;
      const newStatus=newSettled>=Number(credit.approved)?'Settled':'Active';

      const sSeq=await nextValue(tx,'SETTLEMENT:26',1001);
      const settlement=await tx.creditSettlement.create({
        data:{
          receiptNo:`SET-${pad(sSeq,4)}`,
          creditBillId:credit.id,
          amount:body.amount,
          paymentMode:body.mode,
          reference:body.reference,
          remarks:blankToNull(body.remarks),
          receivedBy:staffName(res),
        }
      });

      // A credit settlement is also a bill receipt; record it once in the payment ledger.
      await tx.billPayment.create({data:{receiptNo:settlement.receiptNo,billId:bill.id,amount:body.amount,paymentMode:body.mode,reference:body.reference,remarks:'Credit settlement '+credit.creditId,receivedBy:staffName(res)}});
      const newPaid=Number(bill.paid)+body.amount;
      const paidBill=await tx.bill.update({where:{id:bill.id},data:{paid:newPaid,status:newPaid>=Number(bill.net)?'Paid':'Partial'}});
      const updated=await tx.creditBill.update({
        where:{id:credit.id},
        data:{settled:newSettled,status:newStatus},
      });

      return {
        receiptNumber:settlement.receiptNo,
        creditId:credit.creditId,
        billId:credit.billId,
        patientName:credit.patientName,
        patientId:credit.patientId,
        type:credit.type,
        approvedAmount:Number(credit.approved),
        previouslySettled:Number(credit.settled),
        settlementAmount:body.amount,
        remainingBalance:Math.max(0,Number(credit.approved)-newSettled),
        paymentMode:body.mode,
        reference:body.reference,
        status:newStatus,
        credit:creditView(updated),bill:billView(paidBill),
      };
    });

    res.json(result);
  });

  // ─── 12b. Credit Settlement History ──────────────────────────────────────────
  r.get('/credit-bills/:id/settlements',async(req,res)=>{
    const credit=await prisma.creditBill.findFirst({
      where:{OR:[{id:req.params.id},{creditId:req.params.id}]},
      include:{settlements:{orderBy:{settledAt:'desc'}}},
    });
    if(!credit)throw HttpError.notFound(`Credit record ${req.params.id}`);
    res.json(credit.settlements.map(s=>({
      receiptNo:s.receiptNo,
      date:formatDisplayDate(s.settledAt),
      amount:Number(s.amount),
      mode:s.paymentMode,
      reference:s.reference??'',
      remarks:s.remarks??'',
      receivedBy:s.receivedBy??'',
    })));
  });

  // ─── 13. Collection Reports ──────────────────────────────────────────────────
  r.get('/reports/collection',async(_req,res)=>{
    const [totals,byMode,recent]=await Promise.all([
      prisma.billPayment.aggregate({_sum:{amount:true},_count:true}),
      prisma.billPayment.groupBy({by:['paymentMode'],_sum:{amount:true}}),
      prisma.billPayment.findMany({include:{bill:true},orderBy:{paymentDate:'desc'},take:50}),
    ]);

    const totalCollection=Number(totals._sum.amount??0);
    const modeAmount=(name:string)=>Number(byMode.find(m=>m.paymentMode===name)?._sum.amount??0);
    const cashCollection=modeAmount('Cash');
    const modeNames=Array.from(new Set(['Cash','UPI','Card','Bank Transfer',...byMode.map(m=>m.paymentMode)]));

    res.json({
      totalCollection,
      totalReceipts:totals._count,
      cashCollection,
      digitalCollection:totalCollection-cashCollection,
      modes:modeNames.map(name=>({name,amount:modeAmount(name)})),
      transactions:recent.map(p=>({
        receipt:p.receiptNo,
        date:formatDisplayDate(p.paymentDate),
        patient:p.bill.patientName,
        bill:p.bill.billNo,
        type:p.bill.type,
        mode:p.paymentMode,
        cashier:p.receivedBy||'Staff',
        amount:Number(p.amount),
        status:p.bill.status,
      })),
    });
  });

  // ─── 14. Day-End Summary ─────────────────────────────────────────────────────
  async function dayEndSummary(){
    const since=hospitalDayStart();
    const [payments,refunds,closed]=await Promise.all([
      prisma.billPayment.findMany({where:{paymentDate:{gte:since}}}),
      prisma.billRefund.findMany({where:{status:'Completed',processedAt:{gte:since}}}),
      prisma.billingDayClose.findUnique({where:{closeDate:toDbDate(hospitalToday())}}),
    ]);
    const totalGross=payments.reduce((s,p)=>s+Number(p.amount),0);
    const totalRefunds=refunds.reduce((s,r)=>s+Number(r.amount),0);
    const cashCollection=payments.filter(p=>p.paymentMode==='Cash').reduce((s,p)=>s+Number(p.amount),0);
    return {payments,totalGross,totalRefunds,netCollection:totalGross-totalRefunds,cashCollection,digitalCollection:totalGross-cashCollection,closed};
  }

  r.get('/reports/day-end',async(_req,res)=>{
    const s=await dayEndSummary();
    res.json({
      date:hospitalToday(),
      grossCollection:s.totalGross,
      refundsPaid:s.totalRefunds,
      netCollection:s.netCollection,
      cashCollection:s.cashCollection,
      digitalCollection:s.digitalCollection,
      receiptCount:s.payments.length,
      closed:s.closed?{closedBy:s.closed.closedBy,closedAt:s.closed.closedAt.toISOString(),remarks:s.closed.remarks??''}:null,
    });
  });

  // ─── 15. Day-End Closure ─────────────────────────────────────────────────────
  r.post('/reports/day-end/close',async(req,res)=>{
    const body=z.object({remarks:text(2000).optional()}).parse(req.body);
    const today=toDbDate(hospitalToday());
    const s=await dayEndSummary();
    const data={
      closedBy:staffName(res),
      totalGross:s.totalGross,
      totalRefunds:s.totalRefunds,
      netCollection:s.netCollection,
      cashCollection:s.cashCollection,
      digitalCollection:s.digitalCollection,
      receiptCount:s.payments.length,
      remarks:blankToNull(body.remarks),
    };

    const result=await prisma.billingDayClose.upsert({
      where:{closeDate:today},
      create:{closeDate:today,...data},
      update:{closedAt:new Date(),...data},
    });

    res.json({
      success:true,
      closedDate:fromDbDate(result.closeDate),
      closedBy:result.closedBy,
      netCollection:Number(result.netCollection),
    });
  });

  return r;
}
