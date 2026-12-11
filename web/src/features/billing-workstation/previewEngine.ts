// Standalone design-preview engine. Live mode never calls this module's handler.
export type PreviewState={bills:any[];refunds:any[];credits:any[];payments:any[];settlements:any[];closed:any|null;audit:any[];sequence:number};
export const emptyPreview=():PreviewState=>({bills:[],refunds:[],credits:[],payments:[],settlements:[],closed:null,audit:[],sequence:0});
export function previewRequest(state:PreviewState,path:string,method:string,body:any={},lookups:any={patients:[],doctors:[],services:[]},now=new Date().toISOString()):any{
 const parts=path.split('?')[0].split('/').filter(Boolean).map(decodeURIComponent);const [,kind,id,action]=parts;
 const record=(rows:any[])=>{const row=rows.find(r=>r.id===id||r.creditId===id);if(!row)throw Error('Record was not found. Refresh the list.');return row};
 const positive=(n:any)=>{if(!Number.isFinite(n)||n<=0)throw Error('Enter a positive amount.');return n};
 const audit=(name:string,reference:string)=>state.audit.push({action:name,reference,at:now});
 const receipt=(b:any,amount:number,mode:string,reference='')=>{positive(amount);if(b.status==='Cancelled')throw Error('Cancelled bills cannot receive payments.');if(amount>Math.round((b.net-b.paid)*100)/100)throw Error('Payment exceeds the remaining bill balance.');if(mode!=='Cash'&&!reference.trim())throw Error('Enter the transaction reference.');const p={id:'PREVIEW-PAY-'+(++state.sequence),receiptNo:'PREVIEW-REC-'+state.sequence,billId:b.id,amount,mode,reference,date:now,paymentDate:now,receivedBy:'Preview user'};state.payments.unshift(p);b.paid=Math.round((b.paid+amount)*100)/100;b.status=b.paid>=b.net?'Paid':'Partial';b.updatedAt=now;audit('Payment',b.id);return p};
 const accounts=()=>state.bills.filter(b=>b.status!=='Cancelled'&&b.net>b.paid).map(b=>({id:b.id,patient:b.patient,patientId:b.patientId,type:b.type,net:b.net,paid:b.paid,due:b.date,status:b.paid?'Partially Paid':'Unpaid'}));
 if(method==='GET'){
  if(kind==='lookups')return lookups;
  if(kind==='bills'){if(!id)return state.bills;const b=record(state.bills);return {...b,payments:state.payments.filter(p=>p.billId===b.id),refunds:state.refunds.filter(r=>r.billId===b.id)}}
  if(kind==='refunds')return id?record(state.refunds):state.refunds;
  if(kind==='credit-accounts')return accounts();
  if(kind==='credit-bills'){if(action==='settlements'){const c=record(state.credits);return state.settlements.filter(s=>s.creditId===c.creditId)}return id?record(state.credits):state.credits}
  if(kind==='reports'){
   const ps=state.payments.filter(p=>p.date.slice(0,10)===now.slice(0,10));const total=ps.reduce((n,p)=>n+p.amount,0),cash=ps.filter(p=>p.mode==='Cash').reduce((n,p)=>n+p.amount,0),refunds=state.refunds.filter(r=>r.status==='Completed'&&r.processedDate?.slice(0,10)===now.slice(0,10)).reduce((n,r)=>n+r.amount,0);
   if(id==='day-end')return {date:now.slice(0,10),grossCollection:total,refundsPaid:refunds,netCollection:total-refunds,cashCollection:cash,digitalCollection:total-cash,receiptCount:ps.length,closed:state.closed};
   return {totalCollection:total,totalReceipts:ps.length,cashCollection:cash,digitalCollection:total-cash,modes:[...new Set(ps.map(p=>p.mode))].map(name=>({name,amount:ps.filter(p=>p.mode===name).reduce((n,p)=>n+p.amount,0)})),transactions:ps.map(p=>{const b=state.bills.find(b=>b.id===p.billId);return {receipt:p.receiptNo,date:p.date,patient:b?.patient,bill:p.billId,type:b?.type,mode:p.mode,cashier:p.receivedBy,amount:p.amount,status:'Recorded'}})};
  }
 }
 if(kind==='bills'&&!id&&method==='POST'){
  if(!body.patientId||!body.patientName||!body.date||!body.items?.length)throw Error('Select a patient, date and at least one bill item.');
  const totals=calculateBill(body.items);const no='PREVIEW-BIL-'+(++state.sequence);const b={...body,...totals,id:no,patient:body.patientName,doctor:body.doctorName??'',paid:0,status:totals.net?'Pending':'Paid',updatedAt:now,insuranceType:body.insuranceType??''};state.bills.unshift(b);audit('Create bill',no);return b;
 }
 if(kind==='bills'&&id){const b=record(state.bills);
  if(method==='PATCH'||method==='DELETE'){if(b.status==='Cancelled'||b.paid||state.payments.some(p=>p.billId===b.id)||state.refunds.some(r=>r.billId===b.id))throw Error('Posted bills cannot be changed. Use the refund workflow.');if(method==='DELETE'){if(!body.reason?.trim())throw Error('Enter a cancellation reason.');b.status='Cancelled';audit('Cancel bill',b.id);return null}if(body.updatedAt!==b.updatedAt)throw Error('Bill changed. Refresh before editing.');Object.assign(b,calculateBill(body.items),{items:body.items,notes:body.notes,updatedAt:now});b.status=b.net?'Pending':'Paid';audit('Edit bill',b.id);return b}
  if(action==='payments'&&method==='POST'){const p=receipt(b,body.amount,body.mode,body.reference);return {receiptNumber:p.receiptNo,transactionReference:p.reference,bill:b}}
 }
 if(kind==='refunds'){
  if(!id&&method==='POST'){const b=state.bills.find(b=>b.id===body.billId);if(!b)throw Error('Select the paid bill.');positive(body.amount);const committed=state.refunds.filter(r=>r.billId===b.id&&r.status!=='Rejected').reduce((n,r)=>n+r.amount,0);if(body.amount>b.paid-committed)throw Error('Refund exceeds the available paid amount.');if(!body.reason?.trim())throw Error('Enter a refund reason.');const r={...body,id:'PREVIEW-REF-'+(++state.sequence),patient:b.patient,date:now,status:'Pending Approval'};state.refunds.unshift(r);audit('Request refund',r.id);return r}
  const r=record(state.refunds);
  if(action==='status'&&method==='PATCH'){if(r.status!=='Pending Approval'||!['Approved','Rejected'].includes(body.status))throw Error('This refund was already reviewed.');if(body.status==='Rejected'&&!body.rejectionReason?.trim())throw Error('Enter the rejection reason.');Object.assign(r,body);audit('Review refund',r.id);return r}
  if(action==='process'&&method==='POST'){if(r.status!=='Approved')throw Error('Approve the refund before processing.');if(body.refundMode!=='Cash'&&!body.reference?.trim())throw Error('Enter a transaction reference.');Object.assign(r,{status:'Completed',refundMode:body.refundMode,transactionReference:body.reference,processedDate:now});audit('Process refund',r.id);return r}
 }
 if(kind==='credit-bills'){
  if(!id&&method==='POST'){const b=state.bills.find(b=>b.id===body.billId&&b.status!=='Cancelled');if(!b)throw Error('Select a bill.');positive(body.amount);const committed=state.credits.filter(c=>c.billId===b.id).reduce((n,c)=>n+Math.max(0,c.approved-c.settled),0);if(body.amount>b.net-b.paid-committed)throw Error('Credit exceeds uncovered bill balance.');const c={...body,id:'PREVIEW-CREDIT-'+(++state.sequence),creditId:'PREVIEW-CREDIT-'+state.sequence,patient:b.patient,patientId:b.patientId,type:b.type,approved:body.amount,settled:0,status:'Active'};state.credits.unshift(c);audit('Create credit',c.id);return c}
  if(action==='settle'&&method==='POST'){const c=record(state.credits);positive(body.amount);if(body.amount>c.approved-c.settled)throw Error('Credit is already settled or amount exceeds balance.');const b=state.bills.find(b=>b.id===c.billId);const p=receipt(b,body.amount,body.mode,body.reference);c.settled+=body.amount;c.status=c.settled>=c.approved?'Settled':'Active';const saved={...p,creditId:c.creditId,remarks:body.remarks};state.settlements.unshift(saved);return {receiptNumber:p.receiptNo,reference:p.reference,credit:c,bill:b}}
 }
 if(kind==='reports'&&id==='day-end'&&action==='close'&&method==='POST'){if(state.closed?.closedAt?.slice(0,10)===now.slice(0,10))throw Error('This preview billing day is already closed.');state.closed={closedBy:'Preview user',closedAt:now,remarks:body.remarks};audit('Close day',now.slice(0,10));return state.closed}
 throw Error('This action is not available in the standalone billing preview.');
}
export function calculateBill(items:any[]){if(!items?.length)throw Error('Add at least one bill item.');for(const i of items)if(!i.name?.trim()||!Number.isFinite(i.qty)||i.qty<=0||!Number.isFinite(i.rate)||i.rate<0||!Number.isFinite(i.discount??0)||(i.discount??0)<0||(i.discount??0)>i.qty*i.rate)throw Error('Enter valid item quantities, rates and discounts.');const gross=Math.round(items.reduce((n,i)=>n+i.qty*i.rate,0)*100)/100,discount=Math.round(items.reduce((n,i)=>n+(i.discount??0),0)*100)/100;return{gross,discount,net:Math.round((gross-discount)*100)/100}}
