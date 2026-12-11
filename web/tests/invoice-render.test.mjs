import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
const require=createRequire(import.meta.url);
const {build}=createRequire(require.resolve('vite/package.json'))('esbuild');
const cache=new URL('../node_modules/.cache/',import.meta.url);await mkdir(cache,{recursive:true});
await build({entryPoints:[fileURLToPath(new URL('../src/shared/ui/InvoicePrint.tsx',import.meta.url))],outfile:fileURLToPath(new URL('invoice-render.mjs',cache)),bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',loader:{'.css':'empty'},define:{'import.meta.env':'{"VITE_DATA_MODE":"local"}'}});
globalThis.location={search:'',pathname:'/'};
const {InvoiceSheet,invoiceAmountWords}=await import(new URL('invoice-render.mjs',cache));
assert.equal(invoiceAmountWords(265.5),'Indian Rupees Two Hundred Sixty Five and Fifty Paise Only');
assert.equal(invoiceAmountWords(999.999),'Indian Rupees One Thousand Only');
const data={number:'TEST-001',date:'31 Oct 2026',patient:'Patient <script>alert(1)</script>',lines:[{name:'Item & description',quantity:2,rate:100,discount:10,tax:5}],subtotal:200,discount:10,tax:5,total:195,paid:100};
let checked=0;
for(const kind of ['pharmacy','laboratory','consultation'])for(const design of kind==='pharmacy'?[1,2,3]:[1,2]){
 const html=renderToStaticMarkup(React.createElement(InvoiceSheet,{data:{...data,kind},design}));
 assert(html.includes('invoice-design-'+design));assert(html.includes('TEST-001'));assert(html.includes('₹195.00'));assert(html.includes('₹95.00'));assert(html.includes('&lt;script&gt;'));assert(!html.includes('<script>'));assert(html.includes('Illustrative sample'));assert(!html.includes('<button'));assert(html.includes('Item &amp; description'));checked++;
}
const empty=renderToStaticMarkup(React.createElement(InvoiceSheet,{data:{...data,kind:'laboratory',lines:[]}}));assert(empty.includes('Item details were not supplied'));
console.log(`${checked} invoice variants passed: source data, totals, outstanding balance, escaped content, print-only markup; empty items remain explicit.`);
