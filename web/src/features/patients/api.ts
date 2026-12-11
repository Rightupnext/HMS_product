import {syncFrontOpRows} from '../../shared/data/frontOfficeBridge';
import type {OpVisitList} from '../op-registration/types';
import {api} from '../../shared/api/http';
import {withFallback} from '../../shared/api/dataSource';
import {localPatients,rememberPatient} from './local';
import type {DirectoryPatient,PatientDetail,PatientListFilters,PatientVisit,RegistrationInput} from './types';

const remember=<T extends DirectoryPatient>(p:T)=>{rememberPatient(p);return p};

export const patientsApi={
 list:(f:PatientListFilters={})=>withFallback(async()=>{const items=await api.get<DirectoryPatient[]>('/patients',f);items.forEach(remember);return items},()=>localPatients.list(f)),
 get:(id:string)=>withFallback(async()=>{const d=await api.get<PatientDetail>(`/patients/${id}`);remember(d.patient);return d},()=>localPatients.get(id)),
 create:(input:RegistrationInput)=>withFallback(async()=>{const patient=remember(await api.post<DirectoryPatient>('/patients',input));if(input.opVisit){const visits=await api.get<OpVisitList>('/op-visits',{search:patient.id});syncFrontOpRows(visits.items)}return patient},()=>localPatients.create(input)),
 update:(id:string,input:RegistrationInput)=>withFallback(async()=>remember(await api.put<DirectoryPatient>(`/patients/${id}`,input)),()=>localPatients.update(id,input)),
 visits:(id:string)=>withFallback(()=>api.get<PatientVisit[]>(`/patients/${id}/visits`),()=>localPatients.visits(id)),
};
