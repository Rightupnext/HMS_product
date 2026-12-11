import {appSettings} from '../AppSettings/AppSettings.js';

// Calendar dates are stored as DATE and wall-clock times (slots, admissions) as
// TIMESTAMP without time zone. Both are carried in JS Dates at UTC so they round-trip exactly.

/** 'YYYY-MM-DD' -> Date at UTC midnight. */
export const toDbDate=(iso:string)=>new Date(`${iso.slice(0,10)}T00:00:00Z`);
/** Date (UTC midnight) -> 'YYYY-MM-DD'. */
export const fromDbDate=(d:Date)=>d.toISOString().slice(0,10);
/** 'YYYY-MM-DDTHH:mm' wall-clock -> Date. */
export const toWallClock=(local:string)=>new Date(`${local.slice(0,16)}:00Z`);
/** Date -> 'YYYY-MM-DDTHH:mm' wall-clock. */
export const fromWallClock=(d:Date)=>d.toISOString().slice(0,16);

const tz=appSettings.hospital.timeZone;
const part=(d:Date,opts:Intl.DateTimeFormatOptions)=>new Intl.DateTimeFormat('en-CA',{timeZone:tz,...opts}).format(d);
/** Today's date in the hospital time zone, 'YYYY-MM-DD'. */
export const hospitalToday=()=>part(new Date(),{year:'numeric',month:'2-digit',day:'2-digit'});
/** Current hospital wall-clock time as a Date (see toWallClock). */
export const hospitalNow=()=>{const p=new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());const g=(t:string)=>p.find(x=>x.type===t)!.value;return toWallClock(`${g('year')}-${g('month')}-${g('day')}T${g('hour')}:${g('minute')}`)};
/** Instant -> '09:30 AM' in the hospital time zone. */
export const clockTime=(d:Date)=>new Intl.DateTimeFormat('en-US',{timeZone:tz,hour:'2-digit',minute:'2-digit'}).format(d);
