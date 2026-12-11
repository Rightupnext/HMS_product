import {mkdir,copyFile} from 'node:fs/promises';
await mkdir(new URL('../dist/AppSettings/',import.meta.url),{recursive:true});
await copyFile(new URL('../src/AppSettings/appsettings.json',import.meta.url),new URL('../dist/AppSettings/appsettings.json',import.meta.url));
