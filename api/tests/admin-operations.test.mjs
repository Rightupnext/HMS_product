import assert from 'node:assert/strict';
import express from 'express';
import {superAdminRoutes} from '../dist/SuperAdmin/routes.js';
import {prisma} from '../dist/Database/prisma.js';
let role='nurse';let calls=0;let options;
const original=prisma.patient.findMany;
prisma.patient.findMany=async args=>{calls++;options=args;return Array.from({length:2001},(_,i)=>({id:String(i),patientNo:'P'+i,firstName:'Demo'}))};
const app=express();app.use((req,res,next)=>{res.locals.account={id:'test-admin',role};next()});app.use(superAdminRoutes());app.use((e,req,res,next)=>res.status(e.status??500).json({message:e.message}));
const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const url='http://127.0.0.1:'+server.address().port;
try{
 assert.equal((await fetch(url+'/datasets/patients')).status,403);assert.equal(calls,0);
 role='super-admin';assert.equal((await fetch(url+'/datasets/not-allowed')).status,404);
 const response=await fetch(url+'/datasets/patients');assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'no-store');const data=await response.json();assert.equal(data.rows.length,2000);assert.equal(data.limited,true);assert.equal(options.take,2001);assert.ok(!('passwordHash' in options.select));
 console.log('PASS: administrator-only source reads, source allowlist, no-store, bounded response, safe patient projection');
}finally{prisma.patient.findMany=original;server.closeAllConnections();await new Promise(r=>server.close(r));await prisma.$disconnect()}
