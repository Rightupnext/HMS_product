import express from 'express';
import cors from 'cors';
import {appSettings} from './AppSettings/AppSettings.js';
import {apiRoutes} from './Routes/index.js';
import {requestLogger} from './Middleware/requestLogger.js';
import {errorHandler,notFound} from './Middleware/errorHandler.js';

/** Builds the Express application (no listening), so it can also be used in tests. */
export function createApp(){
 const app=express();
 app.disable('x-powered-by');
 app.use(cors({origin:appSettings.cors.origins,credentials:true}));
 app.use(appSettings.server.apiPrefix+'/pharmacy/invoices',express.json({limit:'6mb'}));
 app.use(express.json({limit:appSettings.limits.jsonBodyLimit}));
 if(appSettings.environment!=='test')app.use(requestLogger);
 app.use(appSettings.server.apiPrefix,apiRoutes());
 app.use(notFound);
 app.use(errorHandler);
 return app;
}
