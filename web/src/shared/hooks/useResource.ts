import {useCallback,useEffect,useRef,useState} from 'react';

/** Loads async data, re-running when `deps` change. `reload()` refetches after a mutation. */
export function useResource<T>(load:()=>Promise<T>,deps:unknown[]){
 const [state,setState]=useState<{data?:T;loading:boolean;error?:Error}>({loading:true});
 const latest=useRef(0);
 const run=useCallback(()=>{
  const id=++latest.current;setState(s=>({...s,loading:true,error:undefined}));
  load().then(data=>{if(id===latest.current)setState({data,loading:false})},(error:Error)=>{if(id===latest.current)setState(s=>({...s,loading:false,error}))});
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },deps);
 useEffect(run,[run]);
 return {...state,reload:run};
}
