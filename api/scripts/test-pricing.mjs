import 'dotenv/config';
import mysql from 'mysql2/promise';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import ts from 'typescript';

const target=process.argv[2]??'pricing';if(!['pricing','laboratory'].includes(target))throw Error('Select pricing or laboratory tests.');
if(!process.env.DATABASE_URL)throw new Error('Set DATABASE_URL to a local MySQL server for the pricing integration tests.');
const root=new URL('../',import.meta.url),connectionUrl=new URL(process.env.DATABASE_URL);
connectionUrl.pathname='/';
const connection=await mysql.createConnection(connectionUrl.toString());
const name=`hms_${target}_test_${Date.now()}_${randomBytes(4).toString('hex')}`;
if(!/^hms_(pricing|laboratory)_test_[0-9a-f_]+$/.test(name))throw new Error('Invalid isolated test database name.');
let created=false;
const run=(args,env)=>{const result=spawnSync(process.execPath,args,{cwd:fileURLToPath(root),env,stdio:'inherit'});if(result.error)throw result.error;if(result.status!==0)throw new Error(`Pricing test command failed (${result.status}).`);};
try{
  await connection.query(`CREATE DATABASE \`${name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);created=true;
  const testUrl=new URL(process.env.DATABASE_URL);testUrl.pathname=`/${name}`;
  const env={...process.env,DATABASE_URL:testUrl.toString(),NODE_ENV:'test',CORS_ORIGINS:'http://127.0.0.1:5173'};
  run(['node_modules/typescript/bin/tsc','-p','tsconfig.json'],env);
  run(['scripts/copy-settings.mjs'],env);
  run(['node_modules/prisma/build/index.js','migrate','deploy'],env);
  const generatedDirectory=new URL('.pricing-test-build/',root),generatedTest=new URL(target+'.integration.test.mjs',generatedDirectory);
  mkdirSync(generatedDirectory,{recursive:true});
  const testSource=readFileSync(new URL('tests/'+target+'.integration.test.ts',root),'utf8').replaceAll("'../src/","'"+new URL('dist/',root).href);
  writeFileSync(generatedTest,ts.transpileModule(testSource,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText);
  try{run(['--test','--test-concurrency=1',fileURLToPath(generatedTest)],env);}finally{unlinkSync(generatedTest);}
}finally{
  if(created)await connection.query(`DROP DATABASE \`${name}\``);
  await connection.end();
}
