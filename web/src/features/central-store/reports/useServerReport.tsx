import {useEffect,useState} from 'react';
import {Alert,Button,Spin} from 'antd';
import {http} from '../../../shared/api/http';
import {applySnapshot,serverMode,type Snapshot} from '../serverSync';

type Kind='stock'|'grn'|'purchase'|'vendor'|'issue'|'ageing'|'consumption';
type Result<T>={rows:T[];snapshot:Snapshot;generatedAt:string};
type State<T>={key:string;rows:T[];loading:boolean;error:string;generatedAt?:string};
export const reportDataLabel=()=>serverMode?'Database records':'Illustrative sample data';
/** Filters are query parameters, never SQL fragments. Older requests cannot overwrite newer results. */
export function useServerReport<T>(kind:Kind,filters:object,refresh:string,fallback:()=>T[]){
 const query=new URLSearchParams(Object.entries(filters).map(([key,value])=>[key,String(value)])).toString();
 const key=kind+'?'+query+'&refresh='+encodeURIComponent(refresh);
 const [retry,setRetry]=useState(0);
 const [state,setState]=useState<State<T>>({key:'',rows:[],loading:true,error:''});
 useEffect(()=>{
  if(!serverMode)return;
  let active=true;
  setState({key,rows:[],loading:true,error:''});
  http<Result<T>>('/central-store/reports/'+kind+'?'+query,{timeoutMs:25000}).then(result=>{
   if(!active)return;
   applySnapshot(result.snapshot);
   setState({key,rows:result.rows,loading:false,error:'',generatedAt:result.generatedAt});
  }).catch((e:unknown)=>{if(active)setState({key,rows:[],loading:false,error:e instanceof Error?e.message:'Unable to load report.'})});
  return()=>{active=false};
 },[key,retry]);
 const current=state.key===key?state:{key,rows:[],loading:true,error:''};
 return {...current,rows:serverMode?current.rows:fallback(),loading:serverMode&&current.loading,error:serverMode?current.error:'',retry:()=>setRetry(n=>n+1)};
}
export function ReportQueryStatus({state}:{state:{loading:boolean;error:string;retry:()=>void}}){
 if(state.error)return <Alert type="error" showIcon title="Report could not be loaded" description={state.error} action={<Button onClick={state.retry}>Retry</Button>}/>;
 return state.loading?<div role="status"><Spin size="small"/> Loading report from database…</div>:null;
}
