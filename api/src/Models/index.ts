// API data contracts. These match the frontend's src/features/*/types.ts exactly,
// so the browser can switch between this server and its local fallback transparently.
import type {AdmissionStatus,AppointmentStatus,BillStatus,CounsellingSessionType,FollowUpPriority,FollowUpTaskStatus,OpVisitStatus,OutreachStatus,ReminderChannel,ReminderStatus} from '@prisma/client';

export type Address={line?:string;area?:string;city?:string;pincode?:string;state?:string};

// ── Patients ──
export type PatientSummaryDto={id:string;name:string;age:number;sex:string;lastVisit:string;type:'Outpatient'|'Inpatient';mobile:string;bloodGroup?:string;registered?:string;admission?:{id:string;date:string;location:string}};
export type PatientRegistrationDto={
 id:string;createdAt:string;opVisit:boolean;visitNumber?:string;consultant?:string;department?:string;visitDate?:string;purpose?:string;fee?:number;payment?:string;
 salutation?:string;firstName:string;lastName?:string;photo?:string;dob?:string;age:number;gender:string;mobile:string;altMobile?:string;email?:string;
 maritalStatus?:string;fatherName?:string;spouseName?:string;motherName?:string;bloodGroup?:string;registrationType?:string;
 communication:Address;permanent:Address;sameAddress:boolean;notes?:string;referralType?:string;referralName?:string;referralDetails?:string;
 insurance?:string;policyNumber?:string;nationality?:string;religion?:string;governmentId?:string;
};
export type PatientDetailDto={patient:PatientSummaryDto;registration:PatientRegistrationDto};
export type PatientVisitDto={kind?:'OP'|'IP';key:string;date:string;number:string;doctor:string;purpose:string;caseSheet:string;status:string;open:boolean};

// ── OP visits ──
export type OpStatusLabel='Waiting'|'In Consulting'|'Completed'|'Cancelled';
export type OpVisitRowDto={id:string;patientId:string;patientName:string;age:number|null;mobile:string;token:string;date:string;time:string;doctor:string;department:string;purpose:string;fee:number;status:OpStatusLabel;labBill:number;serviceBill:number;otherAmount:number;billStatus:'Pending'|'Partial'|'Paid';source:'registration'|'op'};
export type OpVisitListDto={items:OpVisitRowDto[];stats:{total:number;waiting:number;inConsulting:number;completed:number}};
export type OpVisitCreatedDto={id:string;token:string;date:string;patientId:string;patientName:string};

// ── IP admissions & beds ──
export type IpStatusLabel='Admitted'|'Critical'|'Discharged'|'Cancelled';
export type BedDto={id:string;ward:string;wardCode:string;room:string;bed:string;type:string;tariff:number};
export type BedRowDto=BedDto&{occupant?:{admissionId:string;patientId:string;patientName:string}};
export type IpAdmissionRowDto={id:string;visitId:string;patientId:string;patientName:string;age:number|null;bed:string;bedLabel:string;doctor:string;admittedAt:string;status:IpStatusLabel;source:'ip'};
export type IpAdmissionListDto={items:IpAdmissionRowDto[];stats:{total:number;admitted:number;critical:number}};
export type IpAdmissionCreatedDto={id:string;visitId:string;patientId:string;bed:string;bedLabel:string;ward:string};
export type BedOverviewDto={items:BedRowDto[];stats:{total:number;occupied:number;vacant:number}};

// ── Appointments ──
export type ApptStatusLabel='Booked'|'Checked-in'|'Rescheduled'|'Cancelled';
export type AppointmentRowDto={id:string;patientId:string;patientName:string;age:number|null;mobile:string;doctor:string;slot:string;reason:string;status:ApptStatusLabel};
export type AppointmentListDto={items:AppointmentRowDto[];stats:{total:number;upcoming:number;checkedIn:number;cancelled:number}};

// ── Counselling & follow-ups ──
export type CounsellingRecordDto={id:string;patientId:string;patientName:string;session:CounsellingSessionType;sessionAt:string;notes:string;counsellor:string};
export type FollowUpStatusLabel='Overdue'|'Due Today'|'Upcoming'|'Scheduled';
export type FollowUpPriorityLabel='High'|'Medium'|'Low';
export type OutreachStatusLabel='Pending'|'Contacted'|'Not Reachable'|'Confirmed';
export type ReminderStatusLabel='Not Sent'|'Draft Approved'|'Sent';
export type ReminderChannelLabel='SMS'|'WhatsApp'|'Voice Call'|'Email';
export type FollowUpTaskStatusLabel='Not Assigned'|'Open'|'In Progress'|'Completed';
export type FollowUpRowDto={id:string;patientId:string;patientName:string;dueDate:string;mobile:string;doctor:string;fromVisit:string;advice:string;status:FollowUpStatusLabel;appointmentId?:string;
 priority:FollowUpPriorityLabel;outreachStatus:OutreachStatusLabel;reminderStatus:ReminderStatusLabel;taskStatus:FollowUpTaskStatusLabel};
export type FollowUpListDto={items:FollowUpRowDto[];stats:{listed:number;dueToday:number}};
export type FollowUpNoteDto={id:string;text:string;by:string;at:string};
export type FollowUpReminderDto={channel:ReminderChannelLabel;message:string;status:Exclude<ReminderStatusLabel,'Not Sent'>;by:string;at:string};
export type FollowUpTaskDto={assignedTo:string;dueDate:string;priority:FollowUpPriorityLabel;status:Exclude<FollowUpTaskStatusLabel,'Not Assigned'>;description:string;by:string;at:string};
export type FollowUpDetailDto=FollowUpRowDto&{notes:FollowUpNoteDto[];reminders:FollowUpReminderDto[];task?:FollowUpTaskDto;nextAppointment?:string};

// ── Status label <-> enum mappings ──
const invert=<K extends string,V extends string>(m:Record<K,V>)=>Object.fromEntries(Object.entries(m).map(([k,v])=>[v,k])) as Record<V,K>;
export const opStatusLabel:Record<OpVisitStatus,OpStatusLabel>={WAITING:'Waiting',IN_CONSULTING:'In Consulting',COMPLETED:'Completed',CANCELLED:'Cancelled'};
export const opStatusFromLabel=invert(opStatusLabel);
export const billStatusLabel:Record<BillStatus,OpVisitRowDto['billStatus']>={PENDING:'Pending',PARTIAL:'Partial',PAID:'Paid'};
export const ipStatusLabel:Record<AdmissionStatus,IpStatusLabel>={ADMITTED:'Admitted',CRITICAL:'Critical',DISCHARGED:'Discharged',CANCELLED:'Cancelled'};
export const ipStatusFromLabel=invert(ipStatusLabel);
export const priorityLabel:Record<FollowUpPriority,FollowUpPriorityLabel>={HIGH:'High',MEDIUM:'Medium',LOW:'Low'};
export const priorityFromLabel=invert(priorityLabel);
export const outreachLabel:Record<OutreachStatus,OutreachStatusLabel>={PENDING:'Pending',CONTACTED:'Contacted',NOT_REACHABLE:'Not Reachable',CONFIRMED:'Confirmed'};
export const outreachFromLabel=invert(outreachLabel);
export const channelLabel:Record<ReminderChannel,ReminderChannelLabel>={SMS:'SMS',WHATSAPP:'WhatsApp',VOICE_CALL:'Voice Call',EMAIL:'Email'};
export const channelFromLabel=invert(channelLabel);
export const reminderStatusLabel:Record<ReminderStatus,FollowUpReminderDto['status']>={DRAFT_APPROVED:'Draft Approved',SENT:'Sent'};
export const reminderStatusFromLabel=invert(reminderStatusLabel);
export const taskStatusLabel:Record<FollowUpTaskStatus,FollowUpTaskDto['status']>={OPEN:'Open',IN_PROGRESS:'In Progress',COMPLETED:'Completed'};
export const taskStatusFromLabel=invert(taskStatusLabel);
export const apptStatusLabel:Record<AppointmentStatus,ApptStatusLabel>={BOOKED:'Booked',CHECKED_IN:'Checked-in',RESCHEDULED:'Rescheduled',CANCELLED:'Cancelled'};
export const apptStatusFromLabel=invert(apptStatusLabel);
