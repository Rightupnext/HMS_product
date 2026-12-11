// Local (no-server) counselling repository: sessions saved in this browser.
import {directoryPatients} from '../patients/patientRecords';
import {readJson,writeJson} from '../../shared/lib/storage';
import type {CounsellingFilters,CounsellingInput,CounsellingRecord} from './types';

type Stored=CounsellingInput&{id:string;createdAt:string};
const KEY='prems.v2.counselling-sessions';
const readAll=()=>{const v=readJson<Stored[]>(KEY,[]);return Array.isArray(v)?v:[]};
const toRecord=(s:Stored):CounsellingRecord=>({id:s.id,patientId:s.patientId,patientName:directoryPatients.find(p=>p.id===s.patientId)?.name??s.patientId,session:s.session,sessionAt:s.sessionAt,notes:s.notes,counsellor:s.counsellor});

export const localCounselling={
 list(f:CounsellingFilters={}):CounsellingRecord[]{
  const q=(f.search??'').trim().toLowerCase();
  return readAll().map(toRecord).filter(r=>(!q||[r.id,r.patientId,r.patientName,r.notes,r.counsellor].some(v=>v.toLowerCase().includes(q)))&&(!f.date||r.sessionAt.startsWith(f.date))).sort((a,b)=>b.sessionAt.localeCompare(a.sessionAt));
 },
 create(input:CounsellingInput):CounsellingRecord{
  if(!directoryPatients.some(p=>p.id===input.patientId))throw new Error('Select a registered patient.');
  const all=readAll();const record:Stored={...input,id:`CS${String(new Date().getFullYear()).slice(-2)}${String(1001+all.length).padStart(5,'0')}`,createdAt:new Date().toISOString()};
  writeJson(KEY,[...all,record]);return toRecord(record);
 },
};
