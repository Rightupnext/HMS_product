import type {Line,Master} from './service';
import {recognizeInvoice} from './invoiceOcr';
type Extraction={invoiceNumber:string;invoiceDate:string;supplierGstin:string;lines:Line[];sourceText:string;warnings:string[]};
export function parseInvoiceText(text:string,ordered:Line[],medicines:Master[]):Extraction{
 const invoiceNumber=text.match(/(?:invoice|bill)\s*(?:no\.?|number|#)\s*[:#-]?\s*([A-Z0-9][A-Z0-9/-]{2,60})/i)?.[1]??'';
 const rawDate=text.match(/(?:invoice\s*date|bill\s*date|date)\s*[: -]+(\d{4}-\d{2}-\d{2}|\d{2}[/-]\d{2}[/-]\d{4})/i)?.[1]??'';
 const date=/^\d{4}/.test(rawDate)?rawDate:rawDate?rawDate.split(/[/-]/).reverse().join('-'):'';
 const invoiceDate=date&&!Number.isNaN(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date?date:'';
 const supplierGstin=text.match(/\b\d{2}[A-Z]{5}\d{4}[A-Z][A-Z0-9]Z[A-Z0-9]\b/i)?.[0]?.toUpperCase()??'';
 const warnings:string[]=[];
 const lines=ordered.map(o=>{const m=medicines.find(m=>m.id===o.medicineId);const candidates=[m?.name,m?.code,o.name,o.code].filter(Boolean) as string[];
  const row=text.split(/\r?\n/).find(line=>candidates.some(name=>line.toLowerCase().includes(name.toLowerCase())));
  if(!row){warnings.push(`${m?.name??o.name??o.medicineId}: no matching invoice row; order values retained for review.`);return{...o,batch:'',expiry:''}}
  // Only explicitly labelled values are extracted. Unlabelled numeric columns require manual review.
  const qty=row.match(/(?:qty|quantity)\s*[:=]\s*(\d+)/i),price=row.match(/(?:rate|price)\s*[:=]\s*(\d+(?:\.\d{1,2})?)/i),batch=row.match(/batch\s*[:=]\s*([A-Z0-9/-]+)/i),expiry=row.match(/exp(?:iry)?\s*[:=]\s*(\d{4}-\d{2}-\d{2})/i);
  if(!qty||!price||!batch||!expiry)warnings.push(`${m?.name??o.name}: some row fields need manual verification.`);
  return{...o,quantity:qty?Number(qty[1]):o.quantity,pricePaise:price?Math.round(Number(price[1])*100):o.pricePaise,batch:batch?.[1]??'',expiry:expiry?.[1]??''};
 });
 if(!invoiceNumber)warnings.push('Invoice number was not detected.');if(!invoiceDate)warnings.push('Invoice date was not detected.');
 return{invoiceNumber,invoiceDate,supplierGstin,lines,sourceText:text.slice(0,30000),warnings};
}
export async function extractInvoice(file:File,ordered:Line[],medicines:Master[],progress?:(message:string)=>void):Promise<Extraction>{
 let text='';
 if(file.type==='application/pdf'){
  const url='/vendor/pdfjs/pdf.mjs';const pdfjs=await import(/* @vite-ignore */ url);pdfjs.GlobalWorkerOptions.workerSrc='/vendor/pdfjs/pdf.worker.mjs';
  const doc=await pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false}).promise;
  try{if(doc.numPages>30)throw Error('Choose an invoice with 30 pages or fewer.');for(let p=1;p<=doc.numPages;p++){progress?.(`Reading page ${p} of ${doc.numPages}`);const page=await doc.getPage(p),content=await page.getTextContent();let y:number|undefined,pageText='';for(const item of content.items){if(!('str' in item))continue;const next=item.transform?.[5];if(y!==undefined&&Math.abs(next-y)>3)pageText+='\n';pageText+=item.str+' ';y=next;if(item.hasEOL)pageText+='\n'}if(!pageText.trim()){if(doc.numPages>5)throw Error('Scanned PDF invoices are limited to five pages. Upload a smaller file.');const canvas=document.createElement('canvas'),viewport=page.getViewport({scale:1.8});canvas.width=viewport.width;canvas.height=viewport.height;await page.render({canvas,canvasContext:canvas.getContext('2d'),viewport}).promise;const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Scanned page could not be rendered.'))));pageText=await recognizeInvoice(blob,progress);canvas.width=0;canvas.height=0}text+=pageText+'\n'}}finally{await doc.destroy()}
 }else if(file.type.startsWith('text/')||/\.(txt|csv)$/i.test(file.name))text=await file.text();
 else if(file.type.startsWith('image/'))text=await recognizeInvoice(file,progress);
 else throw Error('Choose a PDF, PNG or JPEG invoice.');
 if(!text.trim())throw Error('No selectable text was found. This scanned invoice needs OCR or manual review.');
 return parseInvoiceText(text,ordered,medicines);
}
