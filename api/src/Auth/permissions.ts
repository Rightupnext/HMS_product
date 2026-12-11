import type {Request,RequestHandler,Response} from 'express';
import {prisma} from '../Database/prisma.js';
import {HttpError} from '../Utilities/HttpError.js';
export const permissionActions=['View','Create','Edit','Deactivate','Approve','Print','Export'] as const;
export type PermissionAction=typeof permissionActions[number];
export type Policy={permissions:Record<string,string[]>;reports:string[]};
export function actionFor(req:Pick<Request,'method'|'path'|'body'>):PermissionAction{
 const action=String(req.body?.action??req.body?.decision??'').toLowerCase();
 if(action==='print')return 'Print';
 if(/export/i.test(req.path)||action==='export')return 'Export';
 if(/print/i.test(req.path)||action==='print')return 'Print';
 if(/approve|verify|release|authori[sz]|finali[sz]|decision|\/confirm|\/place/i.test(req.path)||/approve|verify|release|authori[sz]|finali[sz]|confirm/.test(action))return 'Approve';
 if(req.method==='DELETE'||/cancel|deactivate|\/remove/i.test(req.path)||/cancel|deactivate|delete|remove|reject|lock|revoke/.test(action))return 'Deactivate';
 if(['GET','HEAD','OPTIONS'].includes(req.method))return 'View';
 return req.method==='POST'&&!/\/action|\/status|\/resolve|\/transfer|\/discharge|\/intimation/.test(req.path)?'Create':'Edit';
}
export function moduleFor(path:string):string{
 if(path.startsWith('/management'))return 'Reports & Analytics';
 if(path.startsWith('/super-admin')){
  if(/\/users/.test(path))return 'User Management';if(/\/export-authorize|\/datasets/.test(path))return 'Reports & Analytics';
  return 'Master Data Management';
 }
 if(path.startsWith('/pharmacy'))return 'Pharmacy';if(path.startsWith('/ot'))return 'Operation Theatre';
 if(path.startsWith('/central-store'))return 'Central Store & Procurement';if(path.startsWith('/billing')||path.startsWith('/pricing'))return 'Billing & Collections';
 if(path.startsWith('/laboratory'))return 'Laboratory & Diagnostics';if(path.startsWith('/nurse'))return 'Nursing';
 if(path.startsWith('/doctor/nursing')||path.startsWith('/doctor/care'))return 'Doctor & Clinical';if(path.startsWith('/doctor'))return 'Doctor & Clinical';
 if(path.startsWith('/patients'))return 'Patient Registration';if(/\/ip-admissions|\/beds/.test(path))return 'Ward & IP';
 if(/\/appointments|\/op-visits|\/follow-ups|\/counselling/.test(path))return 'Appointments & Queue';
 return 'Dashboard';
}
export function assertGrant(res:Response,module:string,action:PermissionAction,reportCategory?:string){
 const policy=res.locals.permissionPolicy as Policy|undefined;if(!policy)return;
 if(!(policy.permissions[module]??[]).includes(action))throw new HttpError(403,`${action} access is not granted for ${module}.`);
 if(reportCategory&&!policy.reports.includes(reportCategory))throw new HttpError(403,'This report category is not granted to your role.');
}
export function assertDelegation(res:Response,data:any){
 const own=res.locals.permissionPolicy as Policy|undefined;if(!own)return;
 if(!data)throw new HttpError(403,'A restricted administrator must assign a compatible permission configuration.');
 for(const [module,actions] of Object.entries(data.permissions??{}))if((actions as string[]).some(a=>!(own.permissions[module]??[]).includes(a)))throw new HttpError(403,'You cannot delegate permissions outside your own grants.');
 if((data.reports??[]).some((c:string)=>!own.reports.includes(c)))throw new HttpError(403,'You cannot delegate report categories outside your own grants.');
}
const scopeSources:Record<string,string[]>={patients:['patients','visits','admissions','consultations','prescriptions','investigations','bills','appointments'],appointments:['patients','appointments','visits','admissions','audit'],clinical:['consultations','prescriptions','investigations','nursing','wardClinical','approvals','visits','audit'],ward:['wards','beds','admissions','transfers','nursing','visits','audit']};
const reportSources:Record<string,string[]>={'Patient & Registration':['patients','visits','followups','appointments'],'Ward & Inpatient':['admissions','beds'],'Clinical & Laboratory':['nursing','consultations','prescriptions','investigations'],'Pharmacy & Inventory':['pharmacyStock','pharmacySales'],'Purchase & Central Store':['pharmacyPurchases','grn','movements','store'],'Billing & Finance':['bills','payments','fees','dayClose'],'Operation Theatre':['ot'],'Administration':['audit','visits','patients','admissions','investigations','bills']};
export const enforcePermissions:RequestHandler=async(req,res,next)=>{
 const id=res.locals.account?.permissionRoleId;
 if(!id){next();return} // Existing accounts retain their established workspace policy.
 const record=await prisma.adminRecord.findUnique({where:{id}});const data=record?.data as any;
 if(!record||record.kind!=='roles'||data?.Status!=='Active'||data.Workspace!==res.locals.account.role)throw new HttpError(403,'The assigned permission role is unavailable. Contact an administrator.');
 res.locals.permissionPolicy={permissions:data.permissions??{},reports:data.reports??[]};
 if(req.path==='/master-catalog'){const module=({'doctor':'Doctor & Clinical','front-office':'Patient Registration',nurse:'Nursing',laboratory:'Laboratory & Diagnostics',pharmacy:'Pharmacy',pricing:'Billing & Collections',billing:'Billing & Collections',ot:'Operation Theatre','central-store':'Central Store & Procurement','super-admin':'Master Data Management'} as Record<string,string>)[res.locals.account.role];assertGrant(res,module,'View');next();return}let module=moduleFor(req.path);let action=actionFor(req);
 if(req.path==='/super-admin/state'){if(!Object.values(res.locals.permissionPolicy.permissions as Record<string,string[]>).some(a=>a.includes('View')))throw new HttpError(403,'No administration views are granted.');next();return}
 if(req.path==='/super-admin/records'){
  module=req.body?.kind==='roles'?'Roles & Permissions':['hospital','departments','facilities','operating','branding'].includes(req.body?.kind)?'Hospital Configuration':'Master Data Management';
  action=await prisma.adminRecord.findUnique({where:{id:req.body?.id??''},select:{id:true}})?'Edit':'Create';
 }
 // Dataset requests carry a view scope, so a report grant cannot be used to
 // bypass a denied operational module (or the other way round).
 if(req.path.startsWith('/super-admin/datasets')){
  const scope=String(req.query.scope??'reports');module=({patients:'Patient Registration',appointments:'Appointments & Queue',clinical:'Doctor & Clinical',ward:'Ward & IP',dashboard:'Dashboard',reports:'Reports & Analytics'} as Record<string,string>)[scope]??'Reports & Analytics';
  const source=req.path.split('/').pop()!;if(source==='audit')assertGrant(res,'Audit Logs','View');const category=String(req.query.category??'');
  if(scope==='reports'&&!(reportSources[category]??[]).includes(source))throw new HttpError(403,'This source is not part of the requested report category.');
  if(scope!=='reports'&&scope!=='dashboard'&&!(scopeSources[scope]??[]).includes(source))throw new HttpError(403,'This source is not available in the requested view.');
  if(scope==='dashboard'){const needed=({patients:'Patient Registration',visits:'Appointments & Queue',admissions:'Ward & IP',beds:'Ward & IP',bills:'Billing & Collections',ot:'Operation Theatre',investigations:'Laboratory & Diagnostics'} as Record<string,string>)[source];if(!needed)throw new HttpError(403,'Unknown overview source.');assertGrant(res,needed,'View')}
  assertGrant(res,module,'View',scope==='reports'?String(req.query.category):undefined);next();return;
 }
 assertGrant(res,module,action);
 // Clinical datasets use PUT for both draft edits and final approval. Compare
 // authoritative records before deciding if an Approve grant is also needed.
 if(req.method==='PUT'&&/^\/doctor\/state\//.test(req.path)){
  const kind=req.path.split('/').pop()!;const saved=await prisma.clinicalDataset.findUnique({where:{kind}});
  const flatten=(p:any):any[]=>Array.isArray(p)?p:p&&typeof p==='object'?Object.values(p).flatMap(v=>Array.isArray(v)?v:[]):[];
  const before=flatten(saved?.payload);const approval=(r:any)=>r.approved===true||['Approved','Authorised','Authorized','Completed','Reviewed'].includes(r.status);
  if(flatten(req.body?.payload).some(r=>approval(r)&&!approval(before.find(b=>(b.id??b.admissionId)===(r.id??r.admissionId))??{})))assertGrant(res,module,'Approve');
 }
 next();
};


