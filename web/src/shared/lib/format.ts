import dayjs from 'dayjs';

export const money=(n:number)=>`₹${n.toLocaleString('en-IN')}`;
export const tariff=(n:number)=>n.toLocaleString('en-IN',{minimumFractionDigits:2});
export const dateShort=(s:string)=>dayjs(s).format('DD MMM YYYY');
export const dateDash=(s:string)=>dayjs(s).format('DD-MMM-YYYY');
export const dateTimeDash=(s:string)=>dayjs(s).format('DD-MMM-YYYY HH:mm');
export const slot=(s:string)=>dayjs(s).format('DD MMM, hh:mm A');
export const clock=(iso:string)=>new Date(iso).toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'});
export const dash=(v?:string|number|null)=>v===undefined||v===null||v===''?'—':String(v);
export const twoDigits=(n:number)=>n.toString().padStart(2,'0');
