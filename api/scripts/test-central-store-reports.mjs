import {mkdtempSync,readFileSync,writeFileSync,unlinkSync,rmdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import ts from 'typescript';

// No database or demo seeding required. Compile the pure engine and run Node's test runner.
const root=new URL('../',import.meta.url);
const directory=mkdtempSync(fileURLToPath(new URL('.central-store-report-test-',root)));
const engine=new URL('reports.mjs',pathToFileURL(directory+'/'));
const suite=new URL('reports.test.mjs',pathToFileURL(directory+'/'));
const compile=source=>ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
try{
 writeFileSync(engine,compile(readFileSync(new URL('src/CentralStore/reports.ts',root),'utf8')));
 const source=readFileSync(new URL('tests/central-store-reports.test.ts',root),'utf8')
  .replaceAll("'../src/CentralStore/reports.js'","'./reports.mjs'")
  .replace("new URL('../prisma/central-store-seed.json',import.meta.url)",JSON.stringify(fileURLToPath(new URL('prisma/central-store-seed.json',root))));
 writeFileSync(suite,compile(source));
 const result=spawnSync(process.execPath,['--test',fileURLToPath(suite)],{stdio:'inherit'});
 if(result.error)throw result.error;
 process.exitCode=result.status??1;
}finally{
 for(const file of [engine,suite]){try{unlinkSync(file)}catch(error){if(error.code!=='ENOENT')throw error}}
 rmdirSync(directory);
}
