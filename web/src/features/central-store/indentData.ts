// Illustrative department indent workflow records. Staff and dates are demonstration data.
import {storeItems} from './storeData';

export type IndentStatus='Draft'|'Submitted'|'Under Review'|'Approved'|'Partially Issued'|'Issued'|'Rejected'|'Cancelled';
export type IndentPriority='Normal'|'Urgent'|'Emergency';
export type IndentLine={itemId:string;requested:number;approved?:number;issued?:number;remarks:string};
export type IndentActivity={at:string;activity:string;staff:string;details:string};
export type Indent={id:string;date:string;department:string;requestedBy:string;priority:IndentPriority;requiredBy:string;status:IndentStatus;purpose:string;items:IndentLine[];linkedIssue?:string;activity:IndentActivity[]};

export const indentStatuses:IndentStatus[]=['Draft','Submitted','Under Review','Approved','Partially Issued','Issued','Rejected','Cancelled'];
export const indentDepartments=['Pharmacy','ICU','Operation Theatre','General Ward','Laboratory'];
export const indentPriorities:IndentPriority[]=['Normal','Urgent','Emergency'];
export const statusColor:Record<IndentStatus,string>={Draft:'default',Submitted:'blue','Under Review':'purple',Approved:'cyan','Partially Issued':'gold',Issued:'green',Rejected:'red',Cancelled:'default'};

const line=(itemId:string,requested:number,remarks='',approved?:number,issued?:number):IndentLine=>({itemId,requested,remarks,approved,issued});
const created=(at:string,staff:string):IndentActivity=>({at,activity:'Created / Draft saved',staff,details:'Draft saved; no stock reserved.'});
const submitted=(at:string,staff:string):IndentActivity=>({at,activity:'Submitted',staff,details:'Request sent to Central Store review.'});

export const initialIndents:Indent[]=[
 {id:'IND-2026-0145',date:'2026-10-28',department:'ICU',requestedBy:'ICU Staff · Demo',priority:'Emergency',requiredBy:'2026-10-28',status:'Under Review',purpose:'Emergency replenishment for ICU.',items:[line('ST-002',20,'Emergency stock')],activity:[created('2026-10-28T07:40','ICU Staff · Demo'),submitted('2026-10-28T07:45','ICU Staff · Demo'),{at:'2026-10-28T08:10',activity:'Under Review',staff:'Store Manager · Demo',details:'Review started; awaiting stock availability.'}]},
 {id:'IND-2026-0144',date:'2026-10-28',department:'Laboratory',requestedBy:'Store Manager',priority:'Normal',requiredBy:'2026-10-30',status:'Draft',purpose:'Routine laboratory supplies.',items:[line('ST-004',5,'Laboratory records'),line('ST-003',8,'Routine use')],activity:[created('2026-10-28T09:15','Store Manager')]},
 {id:'IND-2026-0143',date:'2026-10-28',department:'General Ward',requestedBy:'Ward Staff · Demo',priority:'Urgent',requiredBy:'2026-10-29',status:'Submitted',purpose:'Ward consumables for the week.',items:[line('ST-001',20,'Ward round use'),line('ST-005',10,'Dressing changes')],activity:[created('2026-10-28T08:30','Ward Staff · Demo'),submitted('2026-10-28T08:40','Ward Staff · Demo')]},
 {id:'IND-2026-0142',date:'2026-10-24',department:'ICU',requestedBy:'ICU Staff · Demo',priority:'Urgent',requiredBy:'2026-10-25',status:'Partially Issued',purpose:'Routine ICU consumable replenishment.',linkedIssue:'ISS-2026-0118 · Confirmed 25 Oct 2026',items:[line('ST-001',40,'',30,20),line('ST-003',10,'',10,10)],activity:[created('2026-10-24T08:00','ICU Staff · Demo'),submitted('2026-10-24T08:20','ICU Staff · Demo'),{at:'2026-10-24T11:00',activity:'Reviewed / Approved',staff:'Store Manager · Demo',details:'Syringes approved 30 of 40; gloves approved 10 of 10.'},{at:'2026-10-25T10:00',activity:'Partially Issued',staff:'Store Manager · Demo',details:'Confirmed issue: 20 packs and 10 boxes. 10 approved packs remain.'}]},
 {id:'IND-2026-0141',date:'2026-10-24',department:'Operation Theatre',requestedBy:'OT Staff · Demo',priority:'Normal',requiredBy:'2026-10-26',status:'Rejected',purpose:'Additional theatre gloves.',items:[line('ST-003',60,'Theatre list')],activity:[created('2026-10-24T09:00','OT Staff · Demo'),submitted('2026-10-24T09:10','OT Staff · Demo'),{at:'2026-10-24T12:00',activity:'Rejected',staff:'Store Manager · Demo',details:'Quantity exceeds approved theatre allocation.'}]},
 {id:'IND-2026-0140',date:'2026-10-24',department:'Pharmacy',requestedBy:'Pharmacy Staff · Demo',priority:'Normal',requiredBy:'2026-10-26',status:'Cancelled',purpose:'Stationery for dispensing counter.',items:[line('ST-004',10,'Counter use')],activity:[created('2026-10-24T09:30','Pharmacy Staff · Demo'),submitted('2026-10-24T09:35','Pharmacy Staff · Demo'),{at:'2026-10-24T10:30',activity:'Cancelled',staff:'Pharmacy Staff · Demo',details:'Cancelled by requester before review.'}]},
 {id:'IND-2026-0139',date:'2026-10-24',department:'General Ward',requestedBy:'Ward Staff · Demo',priority:'Normal',requiredBy:'2026-10-25',status:'Approved',purpose:'Ward dressing supplies.',items:[line('ST-005',10,'Dressing changes',10,0)],activity:[created('2026-10-24T10:00','Ward Staff · Demo'),submitted('2026-10-24T10:05','Ward Staff · Demo'),{at:'2026-10-24T13:00',activity:'Reviewed / Approved',staff:'Store Manager · Demo',details:'Gauze approved 10 of 10; awaiting stock issue.'}]},
 {id:'IND-2026-0138',date:'2026-10-24',department:'Operation Theatre',requestedBy:'OT Staff · Demo',priority:'Normal',requiredBy:'2026-10-25',status:'Issued',purpose:'Theatre consumables.',items:[line('ST-001',10,'',10,10),line('ST-003',5,'',5,5)],activity:[created('2026-10-24T07:30','OT Staff · Demo'),submitted('2026-10-24T07:35','OT Staff · Demo'),{at:'2026-10-24T09:00',activity:'Reviewed / Approved',staff:'Store Manager · Demo',details:'All requested quantities approved.'},{at:'2026-10-24T11:30',activity:'Issued',staff:'Store Manager · Demo',details:'Confirmed issue of all approved quantities.'}]},
 {id:'IND-2026-0137',date:'2026-10-23',department:'General Ward',requestedBy:'Ward Staff · Demo',priority:'Normal',requiredBy:'2026-10-24',status:'Issued',purpose:'Ward syringe supply.',linkedIssue:'ISS-2026-0117 · Confirmed 24 Oct 2026',items:[line('ST-001',10,'Ward round use',10,10)],activity:[created('2026-10-23T09:00','Ward Staff · Demo'),submitted('2026-10-23T09:10','Ward Staff · Demo'),{at:'2026-10-23T12:00',activity:'Reviewed / Approved',staff:'Store Manager · Demo',details:'Syringes approved 10 of 10.'},{at:'2026-10-24T15:00',activity:'Issued',staff:'R. Meena',details:'Confirmed issue ISS-2026-0117: 10 packs.'}]},
 {id:'IND-2026-0136',date:'2026-10-22',department:'Laboratory',requestedBy:'Laboratory Staff · Demo',priority:'Normal',requiredBy:'2026-10-24',status:'Approved',purpose:'Laboratory record stationery.',items:[line('ST-004',5,'Laboratory records',5,0)],activity:[created('2026-10-22T10:00','Laboratory Staff · Demo'),submitted('2026-10-22T10:05','Laboratory Staff · Demo'),{at:'2026-10-22T14:00',activity:'Reviewed / Approved',staff:'Store Manager · Demo',details:'Copy paper approved 5 of 5. Draft issue ISS-2026-0116 later cancelled.'}]}
];

const storageKey='prems.central-store.indents';
export function readIndents():Indent[]{try{const saved=JSON.parse(localStorage.getItem(storageKey)||'null');return Array.isArray(saved)?saved:initialIndents}catch{return initialIndents}}
export function writeIndents(all:Indent[]){try{localStorage.setItem(storageKey,JSON.stringify(all))}catch{}}
export function nextIndentId(all:Indent[]){const n=Math.max(0,...all.map(i=>Number(i.id.split('-').at(-1))||0))+1;return `IND-2026-${n.toString().padStart(4,'0')}`}
export const itemOf=(id:string)=>storeItems.find(i=>i.id===id);
export function lineStatus(indent:Indent,l:IndentLine){
 const approved=l.approved??0,issued=l.issued??0;
 if(['Draft','Submitted','Under Review','Rejected','Cancelled'].includes(indent.status))return indent.status;
 if(approved>0&&issued>=approved)return 'Issued';
 if(issued>0)return `Partially Issued · ${approved-issued} pending`;
 return 'Approved · awaiting issue';
}
export const nowStamp=()=>{const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16)};
