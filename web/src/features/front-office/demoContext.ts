// Bridge between the doctor workspace's in-memory demo queue and the front-office
// local data source. The app shell registers the queue and a status callback; local
// front-office repositories read from here instead of receiving props.

export type DemoQueuePatient={id:string;name:string;time:string;status:string;date:string;type:string};
export type QueueStatus='Waiting'|'In Consulting'|'Completed';

let queue:DemoQueuePatient[]=[];
let onStatus:(patientId:string,status:QueueStatus)=>void=()=>{};

export const setDemoQueue=(q:DemoQueuePatient[])=>{queue=q};
export const getDemoQueue=()=>queue;
export const setQueueStatusHandler=(fn:typeof onStatus)=>{onStatus=fn};
export const updateDemoQueueStatus=(patientId:string,status:QueueStatus)=>onStatus(patientId,status);
