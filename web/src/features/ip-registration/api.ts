import {syncFrontAdmissions} from '../../shared/data/frontOfficeBridge';
import {rememberPatient} from '../patients/local';
import type {DirectoryPatient} from '../patients/types';
import {api} from '../../shared/api/http';
import {withFallback} from '../../shared/api/dataSource';
import {localIp} from './local';
import type {Bed,BedOverview,IpAdmissionCreated,IpAdmissionInput,IpAdmissionList,IpFilters} from './types';

export const ipApi={
 settlement:(id:string)=>withFallback(()=>api.get<import('./settlement').AccountSettlement>(`/ip-admissions/${id}/settlement`),()=>localIp.settlement(id)),
 list:(f:IpFilters={})=>withFallback(async()=>{const [data,beds,patients]=await Promise.all([api.get<IpAdmissionList>('/ip-admissions',f),api.get<BedOverview>('/beds'),api.get<DirectoryPatient[]>('/patients')]);patients.forEach(rememberPatient);syncFrontAdmissions(data.items,beds.items);return data},()=>localIp.list(f)),
 admit:(input:IpAdmissionInput)=>withFallback(()=>api.post<IpAdmissionCreated>('/ip-admissions',input),()=>localIp.admit(input)),
 transfer:(id:string,bed:string)=>withFallback(()=>api.post<void>(`/ip-admissions/${id}/transfer`,{bed}),()=>localIp.transfer(id,bed)),
 discharge:(id:string,summary:string)=>withFallback(()=>api.post<void>(`/ip-admissions/${id}/discharge`,{summary}),()=>localIp.discharge(id,summary)),
 cancel:(id:string)=>withFallback(()=>api.post<void>(`/ip-admissions/${id}/cancel`),()=>localIp.cancel(id)),
 intimate:(id:string)=>withFallback(()=>api.post<void>(`/ip-admissions/${id}/intimation`),()=>localIp.intimate(id)),
};

export const bedsApi={
 overview:()=>withFallback(()=>api.get<BedOverview>('/beds'),()=>localIp.beds()),
 vacant:()=>withFallback(()=>api.get<Bed[]>('/beds/vacant'),()=>localIp.vacantBeds()),
};
