import {api} from '../../shared/api/http';
import {withFallback} from '../../shared/api/dataSource';
import {localCounselling} from './local';
import type {CounsellingFilters,CounsellingInput,CounsellingRecord} from './types';

export const counsellingApi={
 list:(f:CounsellingFilters={})=>withFallback(()=>api.get<CounsellingRecord[]>('/counselling-sessions',f),()=>localCounselling.list(f)),
 create:(input:CounsellingInput)=>withFallback(()=>api.post<CounsellingRecord>('/counselling-sessions',input),()=>localCounselling.create(input)),
};
