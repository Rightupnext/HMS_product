// Creates the MySQL database named in DATABASE_URL (api/.env) if it does not exist yet.
// The database name is never hard-coded: change it in .env and rerun `pnpm db:setup`.
import 'dotenv/config';
import mysql from 'mysql2/promise';

const raw=process.env.DATABASE_URL;
if(!raw){console.error('DATABASE_URL is not set. Copy .env.example to .env and fill it in.');process.exit(1)}

const url=new URL(raw);
const database=decodeURIComponent(url.pathname.replace(/^\//,''));
if(!/^[A-Za-z0-9_$-]{1,64}$/.test(database)){console.error(`Invalid database name in DATABASE_URL: "${database}"`);process.exit(1)}

const connection=await mysql.createConnection({host:url.hostname,port:Number(url.port||3306),user:decodeURIComponent(url.username),password:decodeURIComponent(url.password)})
 .catch((e:Error)=>{console.error(`Could not connect to MySQL at ${url.hostname}:${url.port||3306} as "${decodeURIComponent(url.username)}": ${e.message}\nCheck the user and password in DATABASE_URL (api/.env).`);process.exit(1)});
try{
 await connection.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
 console.log(`Database "${database}" is ready on ${url.hostname}:${url.port||3306}.`);
}finally{await connection.end()}
