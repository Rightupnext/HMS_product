export type OTStatus='Scheduled'|'In Progress'|'Completed'|'Cancelled';
export type OTStage='Booking'|'Pre-Op'|'Surgery'|'Post-Op'|'Closed';
export type OTCase={id:string;patient:string;patientNo:string;procedure:string;surgeon:string;theatre:string;date:string;time:string;status:OTStatus;stage:OTStage;anesthesia:string;priority:string;team:Record<string,string>;checklist:Record<string,string>;notes:Record<string,string|Record<string,string>>;recovery:Record<string,string>;handover:Record<string,string>;updatedAt:string};
export type OTTheatre={id:string;status:'Available'|'Occupied'|'Unavailable'|'Maintenance';notes:string};
export type OTState={cases:OTCase[];theatres:OTTheatre[];fumigations:{id:string;theatre:string;date:string;status:string;notes:string}[]};
const names=['Arjun Kumar','Meena Raj','Karthik S','Priya S','Rahul Mani','Lakshmi R','Suresh K','Divya M','Naveen P','Revathi G','Vijay R','Anitha B'];
const procedures=['Appendectomy','Knee Replacement','Hernia Repair','Laparoscopy','Cataract Surgery','Gallbladder Removal','Cataract Surgery','Thyroidectomy','Tonsillectomy','Spinal Surgery','Ureteroscopy','C-Section'];
const times=['09:00','10:30','11:45','08:00','12:15','08:30','18:00','13:30','14:00','15:00','16:00','17:00'];
export const demoState:OTState={
 cases:names.map((patient,i)=>({id:`OTB-${String(1001+i)}`,patient,patientNo:`P-${2041+i}`,procedure:procedures[i],surgeon:['Dr. Ravi','Dr. Priya','Dr. Anand','Dr. Meera','Dr. Nisha'][i%5],theatre:`OT-${String(i%6+1).padStart(2,'0')}`,date:'2026-10-28',time:times[i],status:i===0||i===5?'In Progress':i===3||i===6?'Completed':'Scheduled',stage:i===3||i===6?'Post-Op':i===0||i===5?'Surgery':'Pre-Op',anesthesia:i%3===0?'General':'Spinal',priority:i%4===0?'Urgent':'Routine',team:{anesthetist:'Dr. Anand',scrubNurse:'Nurse Priya',circulatingNurse:'Nurse Divya'},checklist:{consent:i%3===0?'Pending':'Yes',investigations:'Yes',fasting:'Yes',site:'Yes'},notes:{},recovery:{},handover:{},updatedAt:'2026-10-28T09:00:00.000Z'})),
 theatres:Array.from({length:6},(_,i)=>({id:`OT-${String(i+1).padStart(2,'0')}`,status:i===0||i===3?'Occupied':i===5?'Unavailable':'Available',notes:''})),
 fumigations:[{id:'FUM-1001',theatre:'OT-01',date:'2026-10-28',status:'Completed',notes:'Routine theatre fumigation recorded.'}],
};
export function loadPreview():OTState{try{const raw=localStorage.getItem('hms.ot.preview.v1');if(raw){const value=JSON.parse(raw) as OTState;if(Array.isArray(value.cases)&&Array.isArray(value.theatres)&&Array.isArray(value.fumigations))return value}}catch{}return structuredClone(demoState)}
export function savePreview(value:OTState){localStorage.setItem('hms.ot.preview.v1',JSON.stringify(value))}
