export type ApptStatus='Booked'|'Checked-in'|'Rescheduled'|'Cancelled';
export type AppointmentInput={patientId:string;doctor:string;slot:string;reason?:string;followUpId?:string};
export type AppointmentRow={id:string;patientId:string;patientName:string;age:number|null;mobile:string;doctor:string;slot:string;reason:string;status:ApptStatus};
export type AppointmentFilters={search?:string;doctor?:string;date?:string};
export type AppointmentStats={total:number;upcoming:number;checkedIn:number;cancelled:number};
export type AppointmentList={items:AppointmentRow[];stats:AppointmentStats};
export type AppointmentPrefill={patientId:string;doctor?:string;reason?:string;followUpId?:string};
