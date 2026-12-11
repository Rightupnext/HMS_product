import {api} from '../../shared/api/http';
import {withFallback} from '../../shared/api/dataSource';
import {localAppointments} from './local';
import type {AppointmentFilters,AppointmentInput,AppointmentList,AppointmentRow,ApptStatus} from './types';

export const appointmentsApi={
 list:(f:AppointmentFilters={})=>withFallback(()=>api.get<AppointmentList>('/appointments',f),()=>localAppointments.list(f)),
 get:(id:string)=>withFallback(()=>api.get<AppointmentRow>(`/appointments/${id}`),()=>localAppointments.get(id)),
 book:(input:AppointmentInput)=>withFallback(()=>api.post<AppointmentRow>('/appointments',input),()=>localAppointments.book(input)),
 reschedule:(id:string,patch:{doctor:string;slot:string;reason?:string})=>withFallback(()=>api.put<AppointmentRow>(`/appointments/${id}/reschedule`,patch),()=>localAppointments.reschedule(id,patch)),
 setStatus:(id:string,status:ApptStatus)=>withFallback(()=>api.patch<void>(`/appointments/${id}/status`,{status}),()=>localAppointments.setStatus(id,status)),
};
