import { api } from '../../shared/api/http';
import type { DiscountRule, HealthPackage, PriceRecord, PricingStore } from './pricingData';

export type ServerPackage=HealthPackage&{services:PriceRecord[];totalPaise:number;savingsPaise:number};
export const loadPricingCatalog=()=>api.get<PricingStore>('/pricing/catalog');
function revision(value?:number){if(!value)throw new Error('Refresh the catalog before editing this record.');return value;}
export function persistPrice(record:PriceRecord,update:boolean){
  const {code,name,category,serviceType,department,specialty,unit,amountPaise,effectiveFrom,effectiveTo,status}=record;
  const payload={code,name,category,serviceType,department,specialty,unit,amountPaise,effectiveFrom,effectiveTo,status};
  return update?api.put<PriceRecord>(`/pricing/prices/${encodeURIComponent(record.id)}`,{...payload,revision:revision(record.revision)}):api.post<PriceRecord>('/pricing/prices',payload);
}
export function packagePayload(record:HealthPackage){const {code,name,serviceIds,pricePaise,validFrom,validTo,status}=record;return {code,name,serviceIds,pricePaise,validFrom,validTo,status};}
export function persistPackage(record:HealthPackage,update:boolean){
  const payload=packagePayload(record);
  return update?api.put<ServerPackage>(`/pricing/packages/${encodeURIComponent(record.id)}`,{...payload,revision:revision(record.revision)}):api.post<ServerPackage>('/pricing/packages',payload);
}
export const previewServerPackage=(record:HealthPackage)=>api.post<ServerPackage>('/pricing/packages/preview',packagePayload(record));
export function persistDiscount(record:DiscountRule,update:boolean){
  const {code,name,category,percentage,validFrom,validTo,status}=record;const payload={code,name,category,percentage,validFrom,validTo,status};
  return update?api.put<DiscountRule>(`/pricing/discounts/${encodeURIComponent(record.id)}`,{...payload,revision:revision(record.revision)}):api.post<DiscountRule>('/pricing/discounts',payload);
}
