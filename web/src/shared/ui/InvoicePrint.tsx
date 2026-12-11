import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Button,ConfigProvider,Modal,Radio,Space} from 'antd';
import {serverMode} from '../api/dataSource';
import './invoice-print.css';

export type InvoiceLine={name:string;code?:string;batch?:string;expiry?:string;quantity:number;rate:number;discount?:number;tax?:number};
export type InvoiceDocument={kind:'pharmacy'|'laboratory'|'consultation'|'receipt';number:string;date:string;patient:string;patientId?:string;encounter?:string;doctor?:string;staff?:string;status?:string;lines:InvoiceLine[];subtotal:number;discount:number;tax?:number;roundOff?:number;total:number;paid:number;method?:string;reference?:string;amountWords?:string;note?:string};
const money=(n:number)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(n);
const titles={pharmacy:'Pharmacy sales invoice',laboratory:'Laboratory bill',consultation:'Doctor consultation fees',receipt:'Payment receipt'};
const display=(v?:string)=>v||'Not recorded';
export function invoiceAmountWords(amount:number){
 const ones=['Zero','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
 const tens=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
 const words=(n:number):string=>n<20?ones[n]:n<100?tens[Math.floor(n/10)]+(n%10?' '+ones[n%10]:''):n<1000?ones[Math.floor(n/100)]+' Hundred'+(n%100?' '+words(n%100):''):n<100000?words(Math.floor(n/1000))+' Thousand'+(n%1000?' '+words(n%1000):''):n<10000000?words(Math.floor(n/100000))+' Lakh'+(n%100000?' '+words(n%100000):''):words(Math.floor(n/10000000))+' Crore'+(n%10000000?' '+words(n%10000000):'');
 const paise=Math.round(Math.max(0,amount)*100);
 return 'Indian Rupees '+words(Math.floor(paise/100))+(paise%100?' and '+words(paise%100)+' Paise':'')+' Only';
}
export function InvoiceSheet({data:d,design=2}:{data:InvoiceDocument;design?:number}){
 const cells=(pairs:[string,string|undefined][])=>pairs.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{display(value)}</dd></div>);
 return <article className={`hms-invoice invoice-design-${design}`}>
  <header className="invoice-letterhead"><span className="hms-brand" aria-label="HMS"><span className="hms-brand-mark">+</span><span className="hms-brand-text">HMS<small>Hospital Management</small></span></span><div><strong>Chennai Diabetic Foot Care Hospital</strong><p>Dr. Prem’s, Coromandel Towers, Poonamallee High Road,<br/>Kilpauk, Chennai, TN 600010.</p><p>044 4770 4200 · cdfc@chennaidiabeticfootcare.com<br/>www.chennaidiabeticfootcare.com</p></div></header>
  <div className="invoice-title"><h1>{titles[d.kind]}</h1><span>{d.status||'Recorded'}</span></div>
  {!serverMode&&<p className="invoice-sample">Illustrative sample — not valid for billing</p>}
  <dl className="invoice-meta">{cells([['Invoice / Receipt number',d.number],['Bill date & time',d.date],['Recorded by',d.staff]])}</dl>
  <dl className="invoice-patient">{cells([['Patient / Customer',d.patient],['Patient ID',d.patientId],['Visit / Encounter',d.encounter],['Doctor / Prescriber',d.doctor]])}</dl>
  <table className="invoice-items"><thead><tr><th>S.No.</th><th>{d.kind==='laboratory'?'Investigation / Test name':'Description'}</th>{d.kind==='pharmacy'&&<><th>Batch / Expiry</th><th>Item code</th></>}<th>Qty</th><th>Rate</th><th>Discount</th><th>Tax</th><th>Amount</th></tr></thead><tbody>{d.lines.map((l,i)=><tr key={i}><td>{i+1}</td><td>{l.name}{d.kind==='laboratory'&&l.code&&<small>{l.code}</small>}</td>{d.kind==='pharmacy'&&<><td>{display(l.batch)}<small>{display(l.expiry)}</small></td><td>{display(l.code)}</td></>}<td>{l.quantity}</td><td>{money(l.rate)}</td><td>{money(l.discount||0)}</td><td>{money(l.tax||0)}</td><td>{money(l.quantity*l.rate-(l.discount||0)+(l.tax||0))}</td></tr>)}</tbody></table>
  {!d.lines.length&&<p>Item details were not supplied by the billing source.</p>}
  <div className="invoice-summary"><section><h2>Payment details</h2><dl>{cells([['Payment method',d.method],['Amount paid',money(d.paid)],['Balance due',money(Math.max(0,d.total-d.paid))],['Payment reference',d.reference]])}</dl></section><section className="invoice-totals"><dl>{cells([['Subtotal',money(d.subtotal)],['Discount',money(-d.discount)],['Applicable tax',money(d.tax||0)],['Round-off',money(d.roundOff||0)]])}</dl><div className="invoice-net"><strong>Net payable / Grand total</strong><b>{money(d.total)}</b></div></section></div>
  <p className="invoice-words">Amount in words: {d.amountWords||invoiceAmountWords(d.total)}</p>
  {d.note&&<p className="invoice-note">{d.note}</p>}
  <footer><div><span>Computer-generated document.</span><span className="invoice-signature">Authorized staff / Signature</span></div><p>Please retain this receipt for your records. Subject to hospital policy.</p></footer>
 </article>;
}

// Printing is isolated from the application shell: no menus, buttons or unrelated records.
export function requestInvoicePrint(data:InvoiceDocument){
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
 const close=()=>{root.unmount();host.remove()};
 function Picker(){
  const [design,setDesign]=useState(2),[printing,setPrinting]=useState(false),[error,setError]=useState('');
  function print(){
   setPrinting(true);setError('');const frame=document.createElement('iframe');frame.title='Invoice print document';frame.className='invoice-print-frame';document.body.appendChild(frame);
   const target=frame.contentDocument;
   if(!target){frame.remove();setPrinting(false);setError('Print preview could not open. Please retry.');return}
   target.open();target.write('<!doctype html><html><head><meta charset="utf-8"><title>Hospital invoice</title></head><body></body></html>');target.close();
   // Clone loaded styles so the selected layout matches the visible preview.
   const loads:Promise<unknown>[]=[];
   document.querySelectorAll('style,link[rel="stylesheet"]').forEach(style=>{const copy=style.cloneNode(true) as HTMLElement;if(copy.tagName==='LINK')loads.push(new Promise(resolve=>{copy.onload=()=>resolve(null);copy.onerror=()=>resolve(null)}));target.head.appendChild(copy)});
   target.body.className='invoice-output';target.body.appendChild(host.querySelector('.hms-invoice')!.cloneNode(true));
   const imgs=Array.from(target.images).map(img=>img.complete?Promise.resolve():new Promise(resolve=>{img.onload=resolve;img.onerror=resolve}));
   let cleaned=false;const cleanup=()=>{if(cleaned)return;cleaned=true;frame.remove();setPrinting(false)};
   frame.contentWindow?.addEventListener('afterprint',cleanup,{once:true});
   Promise.all([...loads,...imgs,target.fonts.ready]).then(()=>{try{frame.contentWindow?.focus();frame.contentWindow?.print()}catch{setError('Printing is unavailable. Please retry using your browser.');cleanup()}});
   // Some browsers omit afterprint; leave the document available while the dialog is open.
   window.setTimeout(cleanup,300000);
  }
  return <ConfigProvider theme={{token:{colorPrimary:'#1a6fb5',fontFamily:"'Poppins','Segoe UI',sans-serif"}}}><Modal open title="Choose invoice design" width={960} onCancel={close} footer={<Space wrap><Button onClick={close}>Cancel</Button><Button type="primary" loading={printing} onClick={print}>Print selected design</Button></Space>}><p>Choose a layout for this print. To save a PDF, choose “Save as PDF” in the print dialog.</p><Radio.Group value={design} onChange={e=>setDesign(e.target.value)} className="invoice-design-options"><Radio.Button value={1}>Design 1 · Classic</Radio.Button><Radio.Button value={2}>Design 2 · Royal Plum</Radio.Button>{data.kind==='pharmacy'&&<Radio.Button value={3}>Design 3 · Plum banner</Radio.Button>}</Radio.Group>{error&&<p role="alert">{error}</p>}<div className="invoice-preview"><InvoiceSheet data={data} design={design}/></div></Modal></ConfigProvider>;
 }
 root.render(<Picker/>);
}
