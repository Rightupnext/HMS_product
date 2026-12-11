import {api} from '../../shared/api/http';
import {withFallback} from '../../shared/api/dataSource';
import {localFollowUps} from './local';
import type {FollowUpDetail,FollowUpFilters,FollowUpList,FollowUpReminder,FollowUpTaskInput,OutreachStatus} from './types';

export const followUpsApi={
 list:(f:FollowUpFilters={})=>withFallback(()=>api.get<FollowUpList>('/follow-ups',f),()=>localFollowUps.list(f)),
 get:(id:string)=>withFallback(()=>api.get<FollowUpDetail>(`/follow-ups/${id}`),()=>localFollowUps.get(id)),
 addNote:(id:string,text:string,by:string)=>withFallback(()=>api.post<FollowUpDetail>(`/follow-ups/${id}/notes`,{text,by}),()=>localFollowUps.addNote(id,text,by)),
 setOutreach:(id:string,status:OutreachStatus)=>withFallback(()=>api.patch<FollowUpDetail>(`/follow-ups/${id}/outreach`,{status}),()=>localFollowUps.setOutreach(id,status)),
 saveReminder:(id:string,r:Pick<FollowUpReminder,'channel'|'message'|'status'>,by:string)=>withFallback(()=>api.post<FollowUpDetail>(`/follow-ups/${id}/reminders`,{...r,by}),()=>localFollowUps.saveReminder(id,r,by)),
 saveTask:(id:string,t:FollowUpTaskInput,by:string)=>withFallback(()=>api.put<FollowUpDetail>(`/follow-ups/${id}/task`,{...t,by}),()=>localFollowUps.saveTask(id,t,by)),
};
