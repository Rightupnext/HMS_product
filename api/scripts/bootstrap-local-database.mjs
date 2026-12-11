import {randomBytes} from 'node:crypto';
import {writeFileSync,existsSync} from 'node:fs';
import mysql from 'mysql2/promise';
const secretPath='D:/Codex-HMS-Runtime/local-secrets.json';
if(existsSync(secretPath))throw Error('Local credentials already exist; bootstrap refuses to overwrite them.');
const secret={rootPassword:randomBytes(24).toString('hex'),databasePassword:randomBytes(24).toString('hex'),doctorEmail:'doctor@hms.local',doctorPassword:randomBytes(18).toString('base64url'),frontOfficeEmail:'frontoffice@hms.local',frontOfficePassword:randomBytes(18).toString('base64url')};
const db=await mysql.createConnection({host:'127.0.0.1',port:3307,user:'root',password:''});
try{await db.query('CREATE DATABASE hms_local CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');await db.query(`CREATE USER 'hms_app'@'127.0.0.1' IDENTIFIED BY ${db.escape(secret.databasePassword)}`);await db.query("GRANT ALL PRIVILEGES ON hms_local.* TO 'hms_app'@'127.0.0.1'");await db.query(`ALTER USER 'root'@'localhost' IDENTIFIED BY ${db.escape(secret.rootPassword)}`);writeFileSync(secretPath,JSON.stringify(secret,null,2));writeFileSync('.env',`DATABASE_URL=mysql://hms_app:${secret.databasePassword}@127.0.0.1:3307/hms_local\nPORT=4000\nHOST=127.0.0.1\nNODE_ENV=development\nCORS_ORIGINS=http://127.0.0.1:5175,http://localhost:5175\n`);console.log('New local HMS database created; unique credentials saved locally without printing.');}finally{await db.end()}
