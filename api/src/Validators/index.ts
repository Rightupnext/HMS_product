import {z} from 'zod';

// Request validation schemas. Rules mirror the frontend forms; the server is the source of truth.
/** Required string with the same message whether the field is missing or blank. */
const req=(msg:string)=>z.string({required_error:msg}).trim().min(1,msg);
const text=(max:number)=>z.string().trim().max(max).optional().transform(v=>v||undefined);
const isoDate=z.string({required_error:'Select the date'}).regex(/^\d{4}-\d{2}-\d{2}$/,'Use the date format YYYY-MM-DD').refine(v=>{const d=new Date(v+'T00:00:00Z');return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===v},'Enter a real calendar date');
const wallClock=z.string({required_error:'Select the date and time'}).regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/,'Use the date-time format YYYY-MM-DDTHH:mm').refine(v=>{const d=new Date(v+':00Z');return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,16)===v},'Enter a real calendar date and time');
const mobile=z.string({required_error:'Enter the mobile number'}).regex(/^[6-9]\d{9}$/,'Enter a valid 10-digit mobile number');
const optionalQuery=(s:z.ZodTypeAny)=>s.optional().or(z.literal('').transform(()=>undefined));

const address=z.object({line:text(255),area:text(120),city:text(80),pincode:z.string().regex(/^\d{6}$/,'Enter a 6-digit pincode').optional().or(z.literal('').transform(()=>undefined)),state:text(60)}).default({});

export const registrationSchema=z.object({
 opVisit:z.boolean().default(false),consultant:text(120),department:text(100),visitDate:isoDate.optional(),purpose:text(255),fee:z.number().min(0).max(1_000_000).optional(),payment:text(20),
 salutation:text(10),firstName:req('Enter the first name').pipe(z.string().max(80)),lastName:text(80),
 photo:z.string().max(700_000,'Choose a photo smaller than 500 KB').startsWith('data:image/').optional(),
 dob:isoDate.optional(),age:z.number({required_error:'Enter date of birth or age'}).int().min(0).max(130,'Enter a valid age'),gender:z.enum(['Male','Female','Other'],{required_error:'Select gender'}),
 mobile,altMobile:mobile.optional().or(z.literal('').transform(()=>undefined)),email:z.string().trim().email('Enter a valid email').max(160).optional().or(z.literal('').transform(()=>undefined)),
 maritalStatus:text(20),fatherName:text(120),spouseName:text(120),motherName:text(120),bloodGroup:text(5),registrationType:text(20),
 communication:address,permanent:address,sameAddress:z.boolean().default(false),notes:text(2000),
 referralType:text(40),referralName:text(120),referralDetails:text(255),insurance:text(60),policyNumber:text(60),
 nationality:text(40),religion:text(40),governmentId:text(40),
});
export type RegistrationInput=z.infer<typeof registrationSchema>;

export const patientListQuery=z.object({search:optionalQuery(z.string().max(80)),from:optionalQuery(isoDate),to:optionalQuery(isoDate)});

const feeItem=z.object({item:z.string().trim().min(1).max(60),amount:z.number().min(0).max(1_000_000),mode:z.string().trim().min(1).max(20),earnedDoctor:text(120),earnedAmount:z.number().min(0).max(1_000_000).optional()});
export const opVisitSchema=z.object({
 patientId:req('Select a patient'),date:isoDate,consultant:text(120),department:text(100),speciality:text(80),purpose:text(255),visitType:text(30),grade:text(20),paymentMode:text(20),caseId:text(60),
 packagePatient:z.boolean().optional(),packageName:text(120),notes:text(2000),referralType:text(40),referredBy:text(120),referralDetail:text(255),fees:z.array(feeItem).max(20).default([]),
}).refine(v=>!v.packagePatient||!!v.packageName,{message:'Enter the package name',path:['packageName']});
export type OpVisitInput=z.infer<typeof opVisitSchema>;
export const opStatusSchema=z.object({status:z.enum(['Waiting','In Consulting','Completed','Cancelled'])});
export const opListQuery=z.object({search:optionalQuery(z.string().max(80)),date:optionalQuery(isoDate),department:optionalQuery(z.string()),doctor:optionalQuery(z.string()),status:optionalQuery(z.enum(['Waiting','In Consulting','Completed','Cancelled'])),excludeCancelled:optionalQuery(z.enum(['true','false']))});

export const admissionSchema=z.object({patientId:req('Select a patient'),doctor:text(120),bed:req('Select a vacant bed'),admittedAt:wallClock,reason:text(2000),details:text(2000)});
export type AdmissionInput=z.infer<typeof admissionSchema>;
export const transferSchema=z.object({bed:req('Select a vacant bed')});
export const dischargeSchema=z.object({summary:req('Enter the discharge summary').pipe(z.string().max(4000))});
export const ipListQuery=z.object({search:optionalQuery(z.string().max(80)),date:optionalQuery(isoDate),ward:optionalQuery(z.string()),doctor:optionalQuery(z.string()),status:optionalQuery(z.enum(['Admitted','Critical','Discharged','Cancelled']))});

export const appointmentSchema=z.object({patientId:req('Select a patient'),doctor:req('Select a doctor'),slot:wallClock,reason:text(255),followUpId:z.string().uuid().optional()});
export type AppointmentInput=z.infer<typeof appointmentSchema>;
export const rescheduleSchema=z.object({doctor:req('Select a doctor'),slot:wallClock,reason:text(255)});
export const apptStatusSchema=z.object({status:z.enum(['Booked','Checked-in','Rescheduled','Cancelled'])});
export const apptListQuery=z.object({search:optionalQuery(z.string().max(80)),doctor:optionalQuery(z.string()),date:optionalQuery(isoDate)});

export const counsellingSchema=z.object({patientId:req('Select a patient'),session:z.enum(['PRE','POST','FOLLOW_UP']),sessionAt:wallClock,notes:req('Enter counselling notes').pipe(z.string().max(2000)),counsellor:z.string().trim().min(1).max(120)});
export type CounsellingInput=z.infer<typeof counsellingSchema>;
export const counsellingListQuery=z.object({search:optionalQuery(z.string().max(80)),date:optionalQuery(isoDate)});

export const followUpListQuery=z.object({search:optionalQuery(z.string().max(80)),date:optionalQuery(isoDate),status:optionalQuery(z.enum(['Overdue','Due Today','Upcoming','Scheduled'])),doctor:optionalQuery(z.string().max(120))});
const followUpPriority=z.enum(['High','Medium','Low'],{required_error:'Select the priority'});
export const followUpNoteSchema=z.object({text:req('Enter the follow-up note').pipe(z.string().max(2000,'Keep the note under 2000 characters'))});
export const followUpOutreachSchema=z.object({status:z.enum(['Pending','Contacted','Not Reachable','Confirmed'],{required_error:'Select the outreach status'})});
export const followUpReminderSchema=z.object({channel:z.enum(['SMS','WhatsApp','Voice Call','Email'],{required_error:'Select a communication channel'}),message:req('Enter the reminder message').pipe(z.string().max(480,'Keep the message under 480 characters')),status:z.enum(['Draft Approved','Sent'])});
export type FollowUpReminderInput=z.infer<typeof followUpReminderSchema>;
export const followUpTaskSchema=z.object({assignedTo:req('Select the assigned staff').pipe(z.string().max(120)),dueDate:isoDate,priority:followUpPriority,status:z.enum(['Open','In Progress','Completed'],{required_error:'Select the task status'}),description:text(1000)});
export type FollowUpTaskInput=z.infer<typeof followUpTaskSchema>;
