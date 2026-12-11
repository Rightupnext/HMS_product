import {randomUUID,createHash} from 'node:crypto';
import {z} from 'zod';
import {type Db,Prisma} from '../Database/prisma.js';
import {HttpError} from '../Utilities/HttpError.js';
type Data=Record<string,any>;
const text=(d:Data,k:string,max=150)=>z.string().trim().min(1,`${k} is required`).max(max).parse(d[k]);
const number=(d:Data,k:string,fallback=0)=>z.coerce.number().finite().min(0).max(999999999).parse(d[k]??fallback);
const uuid=()=>randomUUID();
const linkId=(id:string)=>'sync:'+createHash('sha256').update(id).digest('hex').slice(0,48);
const json=(value:unknown)=>value as Prisma.InputJsonValue;
const active=(d:Data)=>d.Status!=='Inactive';
export const sharedKinds=['departments','doctors','referralTypes','referrals','diagnoses','phrases','investigations','wards','rooms','beds','drugs','vendors','categories','locations','items','billing','packages','packageMedicines'];
async function relation(db:Db,kind:string,name:string){
 const model=kind==='departments'?db.department:kind==='wards'?db.ward:kind==='rooms'?db.room:db.csCategory;
 const found=await (model as any).findFirst({where:{OR:[{code:name},...(kind==='rooms'?[]:[{name}])]},select:{id:true}});
 if(!found)throw HttpError.badRequest(`Choose an existing ${kind} record before saving.`);return found.id as string;
}
/** Synchronize inside the same transaction as the administration record/audit. */
export async function syncMaster(db:Db,id:string,kind:string,d:Data,actor:string){
 if(!sharedKinds.includes(kind))return;
 const link=await db.adminRecord.findUnique({where:{id:linkId(id)}});let domainId=(link?.data as Data)?.domainId as string|undefined;
 const match=/^domain:([^:]+):(.+)$/.exec(id);if(match){if(match[1]!==kind)throw HttpError.badRequest('Master identity does not match its type.');domainId=match[2]}
 let code=String(d.Code??d['ICD Code']??'');
 if(!code.trim())throw HttpError.badRequest('A stable master code is required.');
 if(domainId&&(link?.data as Data)?.code&&code!==(link!.data as Data).code)throw HttpError.badRequest('Master codes cannot be changed after creation.');
 const isActive=active(d);const name=String(d.Name??d['Diagnosis Name']??d.Title??'');
 if(['referralTypes','referrals','investigations'].includes(kind))text(d,'Name');
 if(kind==='diagnoses')text(d,'Diagnosis Name');
 if(kind==='phrases'){text(d,'Title');text(d,'Phrase Text',10000)}
 if(kind==='packageMedicines'){
  z.coerce.number().int().positive().parse(d['Default Quantity']);text(d,'Unit',30);
  const pkg=await db.pricingPackage.findFirst({where:{status:'Active',OR:[{id:String(d.Package)},{code:String(d.Package)},{name:String(d.Package)}]}});
  const medicine=await db.pharmacyMaster.findFirst({where:{kind:'medicine',active:true,OR:[{id:String(d.Medicine)},{code:String(d.Medicine)},{name:String(d.Medicine)}]}});
  if(isActive&&(!pkg||!medicine))throw HttpError.badRequest('Choose an active package and medicine.');
 }
 const save=async(model:any,data:Data,identity='code')=>{
  const existing=domainId?await model.findUnique({where:{id:domainId}}):await model.findUnique({where:{[identity]:code}});
  if(!domainId&&existing)throw HttpError.conflict('This code already exists. Edit its existing master record.');
  if(domainId&&!existing)throw HttpError.conflict('The linked master no longer exists. Refresh the master list.');
  if(existing?.code&&existing.code!==code)throw HttpError.badRequest('Master codes cannot be changed.');
  if(existing?.revision&&d._domainRevision!==undefined&&existing.revision!==d._domainRevision)throw HttpError.conflict('This master was changed in another workspace. Refresh before saving.');
  const result=existing?await model.update({where:{id:domainId},data:{...data,...(existing.revision?{revision:{increment:1}}:{})}}):await model.create({data:{id:uuid(),...data}});domainId=result.id;
 };
 if(kind==='departments')await save(db.department,{code:text(d,'Code',20),name:text(d,'Name',100),isActive});
 else if(kind==='doctors')await save(db.doctor,{code:text(d,'Code',20),name:text(d,'Name',120),departmentId:await relation(db,'departments',text(d,'Department')),isActive});
 else if(kind==='wards'){
  if(!isActive&&domainId&&await db.ipAdmission.count({where:{status:{in:['ADMITTED','CRITICAL']},bed:{room:{wardId:domainId}}}}))throw HttpError.conflict('An occupied ward cannot be deactivated.');
  await save(db.ward,{code:text(d,'Code',10),name:text(d,'Name',80),type:String(d.Type??'GENERAL'),tariff:new Prisma.Decimal(number(d,'Tariff')),isActive});
 }else if(kind==='rooms'){
  if(!isActive&&domainId&&await db.ipAdmission.count({where:{status:{in:['ADMITTED','CRITICAL']},bed:{roomId:domainId}}}))throw HttpError.conflict('An occupied room cannot be deactivated.');
  const wardId=await relation(db,'wards',text(d,'Ward'));
  if(domainId){const before=await db.room.findUniqueOrThrow({where:{id:domainId}});if(wardId!==before.wardId&&await db.ipAdmission.count({where:{status:{in:['ADMITTED','CRITICAL']},bed:{roomId:domainId}}}))throw HttpError.conflict('An occupied room cannot be moved to another ward.');}
  await save(db.room,{code:text(d,'Code',20),wardId,isActive});
 }else if(kind==='beds'){
  const roomId=await relation(db,'rooms',text(d,'Room'));
  if(domainId&&await db.ipAdmission.count({where:{bedId:domainId,status:{in:['ADMITTED','CRITICAL']}}})){const before=await db.bed.findUniqueOrThrow({where:{id:domainId}});if(!isActive||roomId!==before.roomId)throw HttpError.conflict('Use the admission transfer workflow before changing an occupied bed.');}
  await save(db.bed,{code:text(d,'Code',20),label:text(d,'Name',10),roomId,isActive});
 }else if(kind==='drugs'){
  const before=domainId?await db.pharmacyMaster.findUnique({where:{id:domainId}}):null;
  if(before&&before.kind!=='medicine')throw HttpError.badRequest('The record is not a medicine.');
  let categoryId='';if(d['Drug Category']){const c=await db.pharmacyMaster.findFirst({where:{kind:'category',active:true,OR:[{id:String(d['Drug Category'])},{name:String(d['Drug Category'])}]}});if(!c)throw HttpError.badRequest('Choose an existing pharmacy drug category.');categoryId=c.id;}
  const data={...(before?.data as Data??{}),generic:String(d['Generic Name']??''),strength:String(d.Strength??''),dosageForm:String(d['Dosage Form']??''),route:String(d.Route??''),prescriptionRequired:d['Prescription Requirement']==='Required',...(categoryId?{categoryId}:{})};
  const existing=domainId?before:await db.pharmacyMaster.findUnique({where:{kind_code:{kind:'medicine',code}}});
  if(existing?.code&&existing.code!==code)throw HttpError.badRequest('Medicine codes cannot be changed.');
  if(!domainId&&existing)throw HttpError.conflict('Medicine code already exists. Edit that record.');
  if(existing&&d._domainRevision!==undefined&&d._domainRevision!==existing.revision)throw HttpError.conflict('Medicine changed. Refresh before saving.');
  const r=existing?await db.pharmacyMaster.update({where:{id:existing.id},data:{name,active:isActive,data:json(data),revision:{increment:1}}}):await db.pharmacyMaster.create({data:{id:uuid(),kind:'medicine',code,name,active:isActive,data:json(data)}});domainId=r.id;
 }else if(kind==='vendors')await save(db.csVendor,{code:text(d,'Code',20),name:text(d,'Name',150),vendorType:String(d['Supplier Type']??''),contactPerson:String(d['Contact Person']??''),phone:String(d.Phone??''),email:String(d.Email??''),city:String(d.City??''),gstin:String(d.GSTIN??''),isActive,updatedBy:actor,...(!domainId?{createdBy:actor}:{})});
 else if(kind==='categories')await save(db.csCategory,{code:text(d,'Code',20),name:text(d,'Name',60),description:String(d.Description??''),isActive,updatedBy:actor,...(!domainId?{createdBy:actor}:{})});
 else if(kind==='locations')await save(db.csLocation,{code:text(d,'Code',20),name:text(d,'Name',100),store:String(d['Store Type']??'Main Store'),building:String(d['Building / Block']??''),floor:String(d.Floor??''),isActive,updatedBy:actor,...(!domainId?{createdBy:actor}:{})});
 else if(kind==='items'){
  const category=await db.csCategory.findFirst({where:{isActive:true,OR:[{code:String(d['Item Category'])},{name:String(d['Item Category'])}]}});if(!category)throw HttpError.badRequest('Choose an active store item category.');
  const location=await db.csLocation.findFirst({where:{isActive:true,OR:[{code:String(d['Default Store Location'])},{name:String(d['Default Store Location'])}]}});if(!location)throw HttpError.badRequest('Choose an active store location.');
  await save(db.csItem,{code:text(d,'Code',20),name:text(d,'Name',150),category:category.name,location:location.name,unit:text(d,'Unit of Measure',30),minimumStock:number(d,'Reorder Level'),reorderLevel:number(d,'Reorder Level'),batchTracked:true,isActive,preferredVendor:String(d['Preferred Vendor']??''),updatedBy:actor,...(!domainId?{createdBy:actor}:{})});
 }else if(kind==='billing'){
  const category=z.enum(['consultation','investigation','surgery','room','procedure','medicine']).parse(String(d.Category).toLowerCase());
  await save(db.pricingPrice,{code:text(d,'Code',60),name:text(d,'Name',180),category,serviceType:category==='consultation'?'OP':'',department:String(d.Department??''),amountPaise:BigInt(Math.round(number(d,'Default Price')*100)),status:isActive?'Active':'Inactive',updatedBy:actor,...(!domainId?{createdBy:actor}:{})});
 }else if(kind==='packages'){
  const from=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).parse(d['Valid From']);const to=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).parse(d['Valid To']);if(to<from)throw HttpError.badRequest('Package validity dates are reversed.');
  await save(db.pricingPackage,{code:text(d,'Code',60),name:text(d,'Name',180),pricePaise:BigInt(Math.round(number(d,'Package Price')*100)),validFrom:new Date(from),validTo:new Date(to),status:isActive?'Active':'Inactive',updatedBy:actor,...(!domainId?{createdBy:actor}:{})});
  if(d['Included Billing Items']!==undefined){const values=Array.isArray(d['Included Billing Items'])?d['Included Billing Items']:String(d['Included Billing Items']).split(',').map(s=>s.trim()).filter(Boolean);if(!values.length)throw HttpError.badRequest('Select at least one included billing item.');const prices=await db.pricingPrice.findMany({where:{status:'Active',OR:values.flatMap((v:string)=>[{id:v},{code:v},{name:v}])}});if(prices.length!==new Set(values).size)throw HttpError.badRequest('Choose valid, distinct active billing items.');await db.pricingPackageService.deleteMany({where:{packageId:domainId}});await db.pricingPackageService.createMany({data:prices.map((p,position)=>({packageId:domainId!,priceId:p.id,position}))});}
 }
 // Referential masters without a dedicated domain table remain authoritative
 // shared catalog records, served to the authorized operational forms.
 if(domainId)await db.adminRecord.upsert({where:{id:linkId(id)},create:{id:linkId(id),kind:'domain-link',data:json({kind,domainId,code,adminId:id})},update:{data:json({kind,domainId,code,adminId:id})}});
}

export async function operationalMasterRecords(db:Db){
 const [departments,doctors,wards,rooms,beds,drugs,vendors,categories,locations,items,prices,packages,drugCategories]=await Promise.all([db.department.findMany(),db.doctor.findMany({include:{department:true}}),db.ward.findMany(),db.room.findMany({include:{ward:true}}),db.bed.findMany({include:{room:true}}),db.pharmacyMaster.findMany({where:{kind:'medicine'}}),db.csVendor.findMany(),db.csCategory.findMany(),db.csLocation.findMany(),db.csItem.findMany(),db.pricingPrice.findMany(),db.pricingPackage.findMany({include:{services:{include:{price:true}}}}),db.pharmacyMaster.findMany({where:{kind:'category'}})]);
 const make=(kind:string,r:any,data:Data)=>({id:`domain:${kind}:${r.id}`,kind,data:{...data,_domainRevision:r.revision},updatedAt:(r.updatedAt??r.createdAt??new Date()).toISOString()});
 return [
 ...departments.map(r=>make('departments',r,{Code:r.code,Name:r.name,Status:r.isActive?'Active':'Inactive'})),
 ...doctors.map(r=>make('doctors',r,{Code:r.code,Name:r.name,Department:r.department?.name,Status:r.isActive?'Active':'Inactive'})),
 ...wards.map(r=>make('wards',r,{Code:r.code,Name:r.name,Type:r.type,Tariff:Number(r.tariff),Status:r.isActive?'Active':'Inactive'})),
 ...rooms.map(r=>make('rooms',r,{Code:r.code,Name:r.code,Ward:r.ward.name,Status:r.isActive?'Active':'Inactive'})),
 ...beds.map(r=>make('beds',r,{Code:r.code,Name:r.label,Room:r.room.code,Status:r.isActive?'Active':'Inactive'})),
 ...drugs.map(r=>{const d=r.data as Data;return make('drugs',r,{Code:r.code,Name:r.name,'Generic Name':d.generic,Strength:d.strength,'Dosage Form':d.dosageForm,'Drug Category':d.categoryId,Route:d.route,'Prescription Requirement':d.prescriptionRequired?'Required':'Not required',Status:r.active?'Active':'Inactive'})}),
 ...vendors.map(r=>make('vendors',r,{Code:r.code,Name:r.name,'Supplier Type':r.vendorType,'Contact Person':r.contactPerson,Phone:r.phone,Email:r.email,City:r.city,GSTIN:r.gstin,Status:r.isActive?'Active':'Inactive'})),
 ...categories.map(r=>make('categories',r,{Code:r.code,Name:r.name,Description:r.description,Status:r.isActive?'Active':'Inactive'})),
 ...locations.map(r=>make('locations',r,{Code:r.code,Name:r.name,'Store Type':r.store,'Building / Block':r.building,Floor:r.floor,Status:r.isActive?'Active':'Inactive'})),
 ...items.map(r=>make('items',r,{Code:r.code,Name:r.name,'Item Category':r.category,'Default Store Location':r.location,'Preferred Vendor':r.preferredVendor,'Unit of Measure':r.unit,'Reorder Level':r.reorderLevel,Status:r.isActive?'Active':'Inactive'})),
 ...prices.map(r=>make('billing',r,{Code:r.code,Name:r.name,Category:r.category,Department:r.department,'Default Price':Number(r.amountPaise)/100,Status:r.status})),
 ...drugCategories.map(r=>make('drugCategories',r,{Code:r.code,Name:r.name,Status:r.active?'Active':'Inactive'})),
 ...packages.map(r=>make('packages',r,{Code:r.code,Name:r.name,'Package Price':Number(r.pricePaise)/100,'Valid From':r.validFrom.toISOString().slice(0,10),'Valid To':r.validTo.toISOString().slice(0,10),'Included Billing Items':r.services.map(s=>s.price.name),Status:r.status}))];
}

