let scriptReady:Promise<void>|undefined;
function loadOcr(){return scriptReady??=new Promise<void>((resolve,reject)=>{const script=document.createElement('script');script.src='/vendor/tesseract/tesseract.min.js';script.onload=()=>resolve();script.onerror=()=>{scriptReady=undefined;reject(Error('OCR resources could not be loaded.'))};document.head.appendChild(script)})}
/** Local English OCR. No document bytes are sent to a remote extraction service. */
export async function recognizeInvoice(image:Blob|string,progress?:(message:string)=>void):Promise<string>{
 await loadOcr();const tess=(window as any).Tesseract;
 const assets=location.origin+'/vendor/tesseract/';
 const worker=await tess.createWorker('eng',1,{workerPath:assets+'worker.min.js',corePath:assets+'tesseract-core-lstm.wasm.js',langPath:assets,gzip:false,workerBlobURL:false,logger:(m:any)=>progress?.(`${m.status}${typeof m.progress==='number'?' · '+Math.round(m.progress*100)+'%':''}`)});
 let timer:ReturnType<typeof setTimeout>|undefined;
 try{return await Promise.race([worker.recognize(image).then((r:any)=>String(r.data.text??'')),new Promise<string>((_,reject)=>{timer=setTimeout(()=>reject(Error('OCR took too long. Use a clearer invoice or enter the fields manually.')),180000)})])}finally{if(timer)clearTimeout(timer);await worker.terminate()}
}
