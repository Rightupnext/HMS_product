export type IpStatus='Admitted'|'Critical'|'Discharged'|'Cancelled';
export type Bed={id:string;ward:string;wardCode:string;room:string;bed:string;type:string;tariff:number};
export type BedRow=Bed&{occupant?:{admissionId:string;patientId:string;patientName:string}};

export type IpAdmissionInput={patientId:string;doctor?:string;bed:string;admittedAt:string;reason?:string;details?:string};
export type IpAdmissionCreated={id:string;visitId:string;patientId:string;bed:string;bedLabel:string;ward:string};
export type IpAdmissionRow={id:string;visitId:string;patientId:string;patientName:string;age:number|null;bed:string;bedLabel:string;doctor:string;admittedAt:string;status:IpStatus;source:'ward'|'ip'};
export type IpFilters={search?:string;date?:string;ward?:string;doctor?:string;status?:IpStatus};
export type IpStats={total:number;admitted:number;critical:number};
export type IpAdmissionList={items:IpAdmissionRow[];stats:IpStats};
export type BedOverview={items:BedRow[];stats:{total:number;occupied:number;vacant:number}};
