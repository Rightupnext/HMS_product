import assert from 'node:assert/strict';
import express from 'express';
import {Prisma} from '@prisma/client';
import {managementRoutes} from '../dist/Management/routes.js';
import {prisma} from '../dist/Database/prisma.js';
let role='nurse',calls=0,policy;
const original=prisma.bill.findMany;
prisma.bill.findMany=async()=>{calls++;return Array.from({length:2001},(_,i)=>({id:String(i),net:new Prisma.Decimal('123.45'),notes:'private note',patient:{mobile:'12345'},payments:[]}))};
const app=express();app.use(express.json());app.use((req,res,next)=>{res.locals.account={id:'qa',role};res.locals.permissionPolicy=policy;next()});app.use(managementRoutes());app.use((e,req,res,next)=>res.status(e.status??500).json({message:e.message}));
const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const base='http://127.0.0.1:'+server.address().port;
try{
 assert.equal((await fetch(base+'/datasets/bills')).status,403);assert.equal(calls,0);
 role='management';assert.equal((await fetch(base+'/datasets/audit')).status,404);
 const response=await fetch(base+'/datasets/bills');assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'no-store');const result=await response.json();assert.equal(result.limited,true);assert.equal(result.rows.length,2000);assert.equal(result.rows[0].net,'123.45');assert.ok(!('notes' in result.rows[0]));assert.ok(!('mobile' in result.rows[0].patient));
 assert.equal((await fetch(base+'/datasets/bills',{method:'PUT',headers:{'content-type':'application/json'},body:'{}'})).status,405);
 policy={permissions:{'Reports & Analytics':['View']},reports:[]};
 const out=await fetch(base+'/output-authorize',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'Export'})});assert.equal(out.status,403);
 console.log('PASS management API: role/source boundaries, bounded no-store reads, monetary serialization, data minimization, read-only routes and export grant');
}finally{prisma.bill.findMany=original;server.closeAllConnections();await new Promise(r=>server.close(r));await prisma.$disconnect()}
