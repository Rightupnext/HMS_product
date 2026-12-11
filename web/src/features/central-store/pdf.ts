// Minimal single-page text PDF, matching the laboratory report export. Used for GRN and report downloads.
export const pdfText=(s:string)=>s.replace(/[–—]/g,'-').replace(/·/g,'-').replace(/₹/g,'Rs ').replace(/−/g,'-').replace(/[^\x20-\x7E]/g,' ');
export function textPdf(lines:string[],width=92){
 const wrapped=lines.flatMap(s=>pdfText(String(s)).match(new RegExp(`.{1,${width}}`,'g'))||['']);
 const esc=(s:string)=>s.replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');
 const stream='BT /F1 9 Tf 36 800 Td 14 TL '+wrapped.map((l,i)=>(i?'T* ':'')+'('+esc(l)+') Tj').join('\n')+' ET';
 const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`];
 let pdf='%PDF-1.4\n';const offsets:number[]=[];objs.forEach((o,i)=>{offsets.push(pdf.length);pdf+=`${i+1} 0 obj\n${o}\nendobj\n`});
 const x=pdf.length;pdf+='xref\n0 6\n0000000000 65535 f \n'+offsets.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
 return new Blob([pdf],{type:'application/pdf'});
}
export function downloadBlob(blob:Blob,name:string){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
