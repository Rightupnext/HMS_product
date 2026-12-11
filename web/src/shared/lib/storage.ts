// Browser-storage helpers for the local (no-server) data source.
export function readJson<T>(key:string,fallback:T):T{
 try{const v=JSON.parse(localStorage.getItem(key)||'null');return v===null||typeof v!=='object'?fallback:v as T}catch{return fallback}
}
export function writeJson(key:string,value:unknown){localStorage.setItem(key,JSON.stringify(value))}

/** A keyed map of partial overrides layered on top of read-only seed records. */
export function overrideStore<T extends object>(key:string){
 return {
  all:()=>readJson<Record<string,Partial<T>>>(key,{}),
  get:(id:string)=>readJson<Record<string,Partial<T>>>(key,{})[id],
  patch:(id:string,patch:Partial<T>)=>{const all=readJson<Record<string,Partial<T>>>(key,{});writeJson(key,{...all,[id]:{...all[id],...patch}})},
  clear:(id:string)=>{const all=readJson<Record<string,Partial<T>>>(key,{});delete all[id];writeJson(key,all)},
 };
}

export const todayIso=()=>new Date().toLocaleDateString('en-CA');
