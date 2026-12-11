import type {DirectoryPatient} from './patientRecords';
export type {DirectoryPatient};

export type Address={line?:string;area?:string;city?:string;pincode?:string;state?:string};

/** Full registration record (mirrors the `Patient` + `PatientAddress` tables on the server). */
export type PatientRegistration={
 id:string;createdAt:string;
 opVisit:boolean;visitNumber?:string;consultant?:string;department?:string;visitDate?:string;purpose?:string;fee?:number;payment?:string;
 salutation?:string;firstName:string;lastName?:string;photo?:string;dob?:string;age:number;gender:string;mobile:string;altMobile?:string;email?:string;
 maritalStatus?:string;fatherName?:string;spouseName?:string;motherName?:string;bloodGroup?:string;registrationType?:string;
 communication:Address;permanent:Address;sameAddress:boolean;notes?:string;
 referralType?:string;referralName?:string;referralDetails?:string;insurance?:string;policyNumber?:string;
 nationality?:string;religion?:string;governmentId?:string;
};
export type RegistrationInput=Omit<PatientRegistration,'id'|'createdAt'|'visitNumber'>;

export type PatientDetail={patient:DirectoryPatient;registration:PatientRegistration};
export type PatientVisit={kind?:'OP'|'IP';key:string;date:string;number:string;doctor:string;purpose:string;caseSheet:string;status:string;open:boolean};
export type PatientListFilters={search?:string;from?:string;to?:string};
