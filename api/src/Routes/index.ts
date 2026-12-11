import {managementRoutes} from '../Management/routes.js';
import {masterCatalog} from '../SuperAdmin/catalog.js';
import {enforcePermissions} from '../Auth/permissions.js';
import {superAdminRoutes} from '../SuperAdmin/routes.js';
import {centralStoreRoutes} from '../CentralStore/routes.js';
import {pharmacyRoutes} from '../Pharmacy/routes.js';
import {otRoutes} from '../OT/routes.js';
import {billingRoutes} from '../Billing/billingRoutes.js';
import {pricingRoutes} from '../Pricing/pricingRoutes.js';
import {laboratoryRoutes} from '../Laboratory/laboratoryRoutes.js';
import {nursingWorkflowRoutes,doctorWorkflowRoutes,frontNursingRoutes} from '../Nursing/workflowRoutes.js';
import {nurseCareRoutes,doctorCareRoutes} from '../Nursing/careRoutes.js';
import {HttpError} from '../Utilities/HttpError.js';
import {nursingRoutes,doctorNursingRoutes} from '../Nursing/routes.js';
import {laboratoryIntegration} from '../Clinical/laboratoryIntegration.js';
import {clinicalRoutes} from '../Clinical/routes.js';
import {authRoutes,requireSession,writeOrigin,frontOfficeWrite} from '../Auth/auth.js';
import {Router} from 'express';
import {PatientController} from '../Controllers/PatientController.js';
import {OpVisitController} from '../Controllers/OpVisitController.js';
import {AdmissionController,BedController} from '../Controllers/AdmissionController.js';
import {AppointmentController} from '../Controllers/AppointmentController.js';
import {CounsellingController,FollowUpController} from '../Controllers/CounsellingController.js';
import {ReferenceController} from '../Controllers/ReferenceController.js';

/** Route table: URL → controller action. Express 5 forwards async errors to the error handler. */
export function apiRoutes(){
 const r=Router();
 r.get('/health',ReferenceController.health);
 r.use('/auth',authRoutes());
 r.use('/integrations',laboratoryIntegration());
 r.use(writeOrigin,requireSession,enforcePermissions);r.use(masterCatalog());
 r.use('/pharmacy',pharmacyRoutes());
 r.use('/ot',otRoutes());
 r.use('/central-store',centralStoreRoutes());
 r.use('/super-admin',superAdminRoutes());
 r.use('/management',managementRoutes());
 r.use('/billing',billingRoutes());
 r.use('/pricing',pricingRoutes());
 r.use('/laboratory',laboratoryRoutes());
 r.use('/nurse/workflows',nursingWorkflowRoutes());
 r.use('/doctor/nursing-documentation',doctorWorkflowRoutes());
 r.use('/front-office/nursing',frontNursingRoutes());
 r.use('/nurse/care',nurseCareRoutes());
 r.use('/doctor/care',doctorCareRoutes());
 r.use('/nurse',nursingRoutes());
 r.use('/doctor/nursing',doctorNursingRoutes());
 r.use('/doctor',clinicalRoutes());
 r.use((_req,res,next)=>{if(['nurse','pharmacy','billing','pricing','laboratory','ot','central-store','super-admin','management'].includes(res.locals.account.role))throw new HttpError(403,'Use the assigned workspace.');next()});
 r.use(frontOfficeWrite);
 r.get('/reference/doctors',ReferenceController.doctors);
 r.get('/reference/departments',ReferenceController.departments);

 r.get('/patients',PatientController.list);
 r.post('/patients',PatientController.create);
 r.get('/patients/:id',PatientController.get);
 r.put('/patients/:id',PatientController.update);
 r.get('/patients/:id/visits',PatientController.visits);

 r.get('/op-visits',OpVisitController.list);
 r.post('/op-visits',OpVisitController.create);
 r.patch('/op-visits/:id/status',OpVisitController.setStatus);

 r.get('/ip-admissions',AdmissionController.list);
 r.post('/ip-admissions',AdmissionController.admit);
 r.post('/ip-admissions/:id/transfer',AdmissionController.transfer);
 r.get('/ip-admissions/:id/settlement',AdmissionController.settlement);
 r.post('/ip-admissions/:id/discharge',AdmissionController.discharge);
 r.post('/ip-admissions/:id/cancel',AdmissionController.cancel);
 r.post('/ip-admissions/:id/intimation',AdmissionController.intimate);
 r.get('/beds',BedController.overview);
 r.get('/beds/vacant',BedController.vacant);

 r.get('/appointments',AppointmentController.list);
 r.post('/appointments',AppointmentController.book);
 r.get('/appointments/:id',AppointmentController.get);
 r.put('/appointments/:id/reschedule',AppointmentController.reschedule);
 r.patch('/appointments/:id/status',AppointmentController.setStatus);

 r.get('/counselling-sessions',CounsellingController.list);
 r.post('/counselling-sessions',CounsellingController.create);
  r.get('/follow-ups/:id',FollowUpController.get);
 r.post('/follow-ups/:id/notes',FollowUpController.addNote);
 r.patch('/follow-ups/:id/outreach',FollowUpController.setOutreach);
 r.post('/follow-ups/:id/reminders',FollowUpController.saveReminder);
 r.put('/follow-ups/:id/task',FollowUpController.saveTask);
 r.get('/follow-ups',FollowUpController.list);
 return r;
}




