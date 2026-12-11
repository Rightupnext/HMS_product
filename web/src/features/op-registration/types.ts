export type OpStatus='Waiting'|'In Consulting'|'Completed'|'Cancelled';
export type BillStatus='Pending'|'Partial'|'Paid';
export type FeeItem={item:string;amount:number;mode:string;earnedDoctor?:string;earnedAmount?:number};

/** Payload for New OP Registration (mirrors `OpVisit` + `OpVisitFee`). */
export type OpVisitInput={patientId:string;date:string;consultant?:string;department?:string;speciality?:string;purpose?:string;visitType?:string;grade?:string;paymentMode?:string;caseId?:string;packagePatient?:boolean;packageName?:string;notes?:string;referralType?:string;referredBy?:string;referralDetail?:string;fees:FeeItem[]};
export type OpVisitCreated={id:string;token:string;date:string;patientId:string;patientName:string};

export type OpVisitRow={id:string;patientId:string;patientName:string;age:number|null;mobile:string;token:string;date:string;time:string;doctor:string;department:string;purpose:string;fee:number;status:OpStatus;labBill:number;serviceBill:number;otherAmount:number;billStatus:BillStatus;source:'queue'|'registration'|'op'};
export type OpVisitFilters={search?:string;date?:string;department?:string;doctor?:string;status?:OpStatus;excludeCancelled?:boolean};
export type OpVisitStats={total:number;waiting:number;inConsulting:number;completed:number};
export type OpVisitList={items:OpVisitRow[];stats:OpVisitStats};
