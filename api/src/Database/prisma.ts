import {PrismaClient,Prisma} from '@prisma/client';
import {appSettings} from '../AppSettings/AppSettings.js';

/** Single Prisma client for the process. */
export const prisma=new PrismaClient({log:appSettings.environment==='development'?['warn','error']:['error']});

export type Db=PrismaClient|Prisma.TransactionClient;
export {Prisma};
