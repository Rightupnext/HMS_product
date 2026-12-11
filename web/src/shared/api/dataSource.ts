import {useEffect,useState} from 'react';
import {http} from './http';
export type DataSource='server'|'local'|'unavailable';
const env=(import.meta as unknown as {env:Record<string,string|undefined>}).env;
const review=new URLSearchParams(location.search).get('review')==='1'||location.pathname.startsWith('/review');
export const serverMode=!review&&env.VITE_DATA_MODE==='server';
let current:DataSource=serverMode?'unavailable':'local';
const listeners=new Set<(s:DataSource)=>void>();
const set=(s:DataSource)=>{current=s;listeners.forEach(l=>l(s));return s};
export function probe(_force=false):Promise<DataSource>{return serverMode?http('/health',{timeoutMs:1500}).then(()=>set('server'),()=>set('unavailable')):Promise.resolve(set('local'))}
// Never silently replay a server mutation into browser storage after a dropped response.
export async function withFallback<T>(remote:()=>Promise<T>,local:()=>T|Promise<T>):Promise<T>{if(!serverMode)return local();try{const result=await remote();set('server');return result}catch(e){probe();throw e}}
export function useDataSource(){const [source,update]=useState<DataSource>(current);useEffect(()=>{listeners.add(update);probe();const id=serverMode?setInterval(()=>probe(),15000):undefined;return()=>{listeners.delete(update);if(id)clearInterval(id)}},[]);return source}
