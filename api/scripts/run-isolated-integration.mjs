import mysql from 'mysql2/promise';
import {randomBytes} from 'node:crypto';
import {spawnSync,spawn} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import net from 'node:net';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const rootSecret=randomBytes(24).toString('hex'),appSecret=randomBytes(24).toString('hex');
const occupied=await new Promise(r=>{const s=net.connect({host:'127.0.0.1',port:3308});s.once('connect',()=>{s.destroy();r(true)});s.once('error',()=>r(false));s.setTimeout(1000,()=>{s.destroy();r(false)})});
if(occupied)throw Error('Port 3308 is already in use. Refusing to access an existing database.');
const basedir=process.env.HMS_MYSQL_HOME??'D:/Codex-HMS-Runtime/mysql-8.4.13-winx64';
const datadir=resolve(process.env.HMS_TEST_RUNTIME??'D:/Codex-HMS-Runtime/integration-tests','mysql-'+Date.now());mkdirSync(datadir,{recursive:true});
const executable=resolve(basedir,'bin/mysqld.exe');
const init=spawnSync(executable,['--no-defaults','--initialize-insecure','--basedir='+basedir,'--datadir='+datadir],{encoding:'utf8',windowsHide:true,timeout:120000});
if(init.status!==0)throw Error('Could not initialize the isolated MySQL data directory.');
const processHandle=spawn(executable,['--no-defaults','--basedir='+basedir,'--datadir='+datadir,'--bind-address=127.0.0.1','--port=3308','--mysqlx=OFF','--innodb-buffer-pool-size=64M'],{windowsHide:true,stdio:'ignore'});
let db,lastConnectionError;for(let i=0;i<120;i++){try{db=await mysql.createConnection({host:'127.0.0.1',port:3308,user:'root',password:''});break}catch(e){lastConnectionError=e;await new Promise(r=>setTimeout(r,250))}}
if(!db){processHandle.kill();throw Error('The isolated MySQL connection failed: '+(lastConnectionError?.message??'server did not start'));}
try{
 await db.query(`ALTER USER 'root'@'localhost' IDENTIFIED BY ${db.escape(rootSecret)}`);
 await db.query('CREATE DATABASE hms_integration CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
 await db.query(`CREATE USER 'hms_test'@'127.0.0.1' IDENTIFIED BY ${db.escape(appSecret)}`);
 await db.query("GRANT ALL PRIVILEGES ON hms_integration.* TO 'hms_test'@'127.0.0.1'");
 const env={...process.env,DATABASE_URL:`mysql://hms_test:${appSecret}@127.0.0.1:3308/hms_integration`,NODE_ENV:'test',DOTENV_CONFIG_PATH:resolve(root,'tests/nonexistent-env'),HMS_ISOLATED_TEST:'1'};
 for(const args of [['node_modules/prisma/build/index.js','migrate','deploy'],['--experimental-strip-types','prisma/seed.ts'],['tests/full-stack.integration.mjs']]){
  const r=spawnSync(process.execPath,args,{cwd:root,env,encoding:'utf8',windowsHide:true,timeout:180000});
  const sanitize=s=>String(s??'').replaceAll(rootSecret,'[redacted]').replaceAll(appSecret,'[redacted]');
  console.log(sanitize(r.stdout));if(r.status!==0){console.error(sanitize(r.stderr));throw Error('Isolated integration command failed: '+args[0])}
 }
}finally{try{await db.query('SHUTDOWN')}catch(e){if(!['PROTOCOL_CONNECTION_LOST','ECONNRESET'].includes(e.code))throw e}await db.end().catch(()=>{})}

