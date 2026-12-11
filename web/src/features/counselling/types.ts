export type CounsellingSessionType='PRE'|'POST'|'FOLLOW_UP';
export const sessionLabels:Record<CounsellingSessionType,{short:string;long:string}>={PRE:{short:'PRE',long:'Pre-procedure'},POST:{short:'POST',long:'Post-procedure'},FOLLOW_UP:{short:'FOLLOW-UP',long:'Follow-up'}};

export type CounsellingInput={patientId:string;session:CounsellingSessionType;sessionAt:string;notes:string;counsellor:string};
export type CounsellingRecord={id:string;patientId:string;patientName:string;session:CounsellingSessionType;sessionAt:string;notes:string;counsellor:string};
export type CounsellingFilters={search?:string;date?:string};
