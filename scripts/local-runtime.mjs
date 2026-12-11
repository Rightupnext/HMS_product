import {spawn,execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,existsSync,mkdirSync,openSync,closeSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,join,dirname} from 'node:path';
import net from 'node:net';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),runtime=process.env.HMS_RUNTIME_DIR??'D:/Codex-HMS-Runtime',pidFile=join(runtime,'managed-processes.json');
const mysql=join(runtime,'mysql-8.4.13-winx64','bin','mysqld.exe');const records=existsSync(pidFile)?JSON.parse(readFileSync(pidFile,'utf8')):{};
const alive=port=>new Promise(r=>{const s=net.connect({host:'127.0.0.1',port});s.once('connect',()=>{s.destroy();r(true)});s.once('error',()=>r(false));s.setTimeout(1000,()=>{s.destroy();r(false)})});
const ticks=pid=>{try{return execFileSync('powershell.exe',['-NoProfile','-Command',`(Get-Process -Id ${Number(pid)} -ErrorAction Stop).StartTime.ToUniversalTime().Ticks`],{windowsHide:true,stdio:['ignore','pipe','ignore']}).toString().trim()}catch{return ''}};
function launch(name,exe,args,cwd){mkdirSync(runtime,{recursive:true});const out=openSync(join(runtime,name+'.log'),'a'),err=openSync(join(runtime,name+'.error.log'),'a');const child=spawn(exe,args,{cwd,detached:true,windowsHide:true,stdio:['ignore',out,err]});child.unref();closeSync(out);closeSync(err);records[name]={pid:child.pid,start:ticks(child.pid)};writeFileSync(pidFile,JSON.stringify(records,null,2))}
async function wait(port){for(let i=0;i<40;i++){if(await alive(port))return;await new Promise(r=>setTimeout(r,500))}throw Error('Service did not start on '+port+'; check local runtime logs.')}
const action=process.argv[2]??'status';
if(action==='start'){
 if(!existsSync(join(root,'api','.env'))||!existsSync(join(root,'web','.env.local')))throw Error('Local configuration is missing. See README; credentials are not included in shared ZIPs.');
 if(!await alive(3307)){if(!existsSync(mysql)||!existsSync(join(runtime,'data')))throw Error('The local database runtime is missing.');launch('mysql',mysql,['--no-defaults','--basedir='+join(runtime,'mysql-8.4.13-winx64'),'--datadir='+join(runtime,'data'),'--bind-address=127.0.0.1','--port=3307','--mysqlx=OFF','--innodb-buffer-pool-size=64M','--console'],runtime);await wait(3307)}
 if(!await alive(4000)){launch('api',process.execPath,[join(root,'api','dist','server.js')],join(root,'api'));await wait(4000)}
 if(!await alive(5175)){launch('web',process.execPath,[join(root,'web','node_modules','vite','bin','vite.js'),'--host','127.0.0.1','--port','5175','--strictPort'],join(root,'web'));await wait(5175)}
 const health=await fetch('http://127.0.0.1:4000/api/health').then(r=>r.json());if(health.database!=='up')throw Error('API is listening but database health is not ready.');console.log('HMS ready: http://127.0.0.1:5175/login/doctor and /login/front-office and /login/nurse');
}else if(action==='stop'){
 for(const name of ['web','api']){const r=records[name];if(r&&r.start&&ticks(r.pid)===r.start){process.kill(r.pid);delete records[name]}}
 const r=records.mysql;if(r&&r.start&&ticks(r.pid)===r.start){const secrets=JSON.parse(readFileSync(join(runtime,'local-secrets.json'),'utf8'));const mysql2=await import(new URL('../api/node_modules/mysql2/promise.js',import.meta.url).href);const db=await mysql2.default.createConnection({host:'127.0.0.1',port:3307,user:'root',password:secrets.rootPassword});try{await db.query('SHUTDOWN')}catch(e){if(e.code!=='PROTOCOL_CONNECTION_LOST')throw e}delete records.mysql}
 writeFileSync(pidFile,JSON.stringify(records,null,2));console.log('Stopped services owned by this launcher. Other processes were left running.');
}else if(action==='status'){for(const [name,port]of [['MySQL',3307],['API',4000],['Web',5175]])console.log(name+': '+(await alive(port)?'listening':'stopped'))}else throw Error('Use start, stop or status.');
