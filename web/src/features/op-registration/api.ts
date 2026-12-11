import {syncFrontOpRows} from '../../shared/data/frontOfficeBridge';
import {api} from '../../shared/api/http';
import {withFallback} from '../../shared/api/dataSource';
import {localOpVisits} from './local';
import type {OpStatus,OpVisitCreated,OpVisitFilters,OpVisitInput,OpVisitList} from './types';

export const opVisitsApi={
 list:(f:OpVisitFilters={})=>withFallback(async()=>{const data=await api.get<OpVisitList>('/op-visits',{...f,excludeCancelled:f.excludeCancelled?'true':undefined});syncFrontOpRows(data.items);return data},()=>localOpVisits.list(f)),
 create:(input:OpVisitInput)=>withFallback(()=>api.post<OpVisitCreated>('/op-visits',input),()=>localOpVisits.create(input)),
 setStatus:(id:string,status:OpStatus)=>withFallback(()=>api.patch<void>(`/op-visits/${id}/status`,{status}),()=>localOpVisits.setStatus(id,status)),
};
