// Thin fetch wrapper for the HMS REST API.
export const API_BASE_URL:string=(import.meta as unknown as {env:Record<string,string|undefined>}).env.VITE_API_URL??'http://127.0.0.1:4000/api';

export class ApiError extends Error{
 constructor(message:string,public status:number,public details?:unknown){super(message)}
}

/** Thrown when the server cannot be reached at all (as opposed to an error response). */
export class NetworkError extends Error{}

export async function http<T>(path:string,init:RequestInit&{timeoutMs?:number}={}):Promise<T>{
 const {timeoutMs=8000,...rest}=init;
 const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),timeoutMs);
 let res:Response;
 try{res=await fetch(API_BASE_URL+path,{credentials:'include',...rest,signal:controller.signal,headers:{'Content-Type':'application/json',...rest.headers}})}
 catch{throw new NetworkError('The HMS server could not be reached.')}
 finally{clearTimeout(timer)}
 const body=res.status===204?undefined:await res.json().catch(()=>undefined);
 if(res.status===401&&!path.startsWith('/auth/'))window.dispatchEvent(new Event('hms:session-expired'));
 if(!res.ok)throw new ApiError((body as {message?:string}|undefined)?.message??`Request failed (${res.status})`,res.status,(body as {details?:unknown}|undefined)?.details);
 return body as T;
}

export const api={
 get:<T>(path:string,query?:Record<string,string|number|undefined>)=>http<T>(path+toQuery(query)),
 post:<T>(path:string,body?:unknown)=>http<T>(path,{method:'POST',body:body===undefined?undefined:JSON.stringify(body)}),
 put:<T>(path:string,body:unknown)=>http<T>(path,{method:'PUT',body:JSON.stringify(body)}),
 patch:<T>(path:string,body:unknown)=>http<T>(path,{method:'PATCH',body:JSON.stringify(body)}),
};

function toQuery(query?:Record<string,string|number|undefined>){
 if(!query)return '';
 const params=new URLSearchParams();
 for(const [k,v] of Object.entries(query))if(v!==undefined&&v!=='')params.set(k,String(v));
 const s=params.toString();return s?'?'+s:'';
}
