import assert from 'node:assert/strict';
import {prisma} from '../dist/Database/prisma.js';
import {hashPassword,verifyPassword} from '../dist/Auth/password.js';
import {createApp} from '../dist/app.js';
const password='role-test-password-2026';const passwordHash=await hashPassword(password);
assert(await verifyPassword(password,passwordHash));assert(!await verifyPassword('incorrect',passwordHash));
const accounts=[{id:'doctor1',name:'Test Doctor',email:'doctor@test.invalid',role:'doctor',active:true,passwordHash},{id:'front1',name:'Test Reception',email:'front@test.invalid',role:'front-office',active:true,passwordHash}];const sessions=[];
// Controlled in-memory Prisma boundary. No real database is used by this test.
prisma.account.findUnique=async({where})=>accounts.find(a=>a.email===where.email)??null;
prisma.accountSession.create=async({data})=>{sessions.push(data);return data};
prisma.accountSession.findUnique=async({where})=>{const s=sessions.find(s=>s.tokenHash===where.tokenHash);return s?{...s,account:accounts.find(a=>a.id===s.accountId)}:null};
prisma.accountSession.deleteMany=async({where})=>{for(let i=sessions.length-1;i>=0;i--)if(sessions[i].tokenHash===where.tokenHash)sessions.splice(i,1);return{count:1}};
const server=createApp().listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const url=`http://127.0.0.1:${server.address().port}/api`;
const request=(path,method='GET',body,cookie)=>fetch(url+path,{method,headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},...(body?{body:JSON.stringify(body)}:{})});
try{
 assert.equal((await request('/patients')).status,401);
 assert.equal((await request('/auth/login','POST',{email:accounts[0].email,password,role:'front-office'})).status,401);
 const doctor=await request('/auth/login','POST',{email:accounts[0].email,password,role:'doctor'});assert.equal(doctor.status,200);assert(doctor.headers.get('set-cookie').includes('HttpOnly'));const dc=doctor.headers.get('set-cookie').split(';')[0];assert.equal((await(await request('/auth/me','GET',null,dc)).json()).role,'doctor');assert.equal((await request('/patients','POST',{},dc)).status,403);
 const front=await request('/auth/login','POST',{email:accounts[1].email,password,role:'front-office'});const fc=front.headers.get('set-cookie').split(';')[0];assert.equal((await request('/patients','POST',{},fc)).status,400);assert.equal((await request('/doctor/state','GET',null,fc)).status,403);assert.equal((await request('/op-visits/example/status','PATCH',{status:'Completed'},fc)).status,403);
 const foreign=await fetch(url+'/auth/logout',{method:'POST',headers:{Origin:'https://untrusted.invalid',Cookie:fc}});assert.equal(foreign.status,403);
 assert.equal((await request('/auth/logout','POST',null,dc)).status,204);assert.equal((await request('/auth/me','GET',null,dc)).status,401);
 sessions.find(s=>s.accountId==='front1').expiresAt=new Date(0);assert.equal((await request('/auth/me','GET',null,fc)).status,401);
 console.log('PASS password hashing, login role checks, HttpOnly sessions, API 401/403, origin rejection, expiry and logout (mock database)');
}finally{server.close();await prisma.$disconnect()}
