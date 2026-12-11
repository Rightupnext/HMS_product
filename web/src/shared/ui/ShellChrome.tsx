// Shared navbar pieces used by every workspace shell: sidebar collapse toggle and page greeting.
import React,{createContext,useContext,useEffect,useState} from 'react';
import {MenuFoldOutlined,MenuUnfoldOutlined} from '@ant-design/icons';

export type ShellUser={name:string;email?:string;role?:string};
export const CurrentUserContext=createContext<ShellUser|null>(null);

const KEY='hms.sidebar-collapsed';
const read=()=>{try{return localStorage.getItem(KEY)==='1'}catch{return false}};

/** Collapses every workspace sidebar to icons only (desktop). State is remembered per browser. */
export function SidebarCollapseToggle(){
 const [collapsed,setCollapsed]=useState(read);
 useEffect(()=>{
  document.body.classList.toggle('hms-collapsed',collapsed);
  try{localStorage.setItem(KEY,collapsed?'1':'0')}catch{}
 },[collapsed]);
 useEffect(()=>{
  // While collapsed, opening a menu group expands the sidebar so its sub-pages are reachable.
  const onClick=(e:MouseEvent)=>{
   if(!document.body.classList.contains('hms-collapsed'))return;
   const t=e.target as HTMLElement;
   if(t.closest('aside .ant-menu-submenu-title'))setCollapsed(false);
  };
  document.addEventListener('click',onClick,true);
  return()=>{document.removeEventListener('click',onClick,true);document.body.classList.remove('hms-collapsed')};
 },[]);
 return <button type="button" className="hms-collapse-toggle" aria-label={collapsed?'Expand sidebar':'Collapse sidebar'} title={collapsed?'Expand sidebar':'Collapse sidebar'} aria-pressed={collapsed} onClick={()=>setCollapsed(c=>!c)}>{collapsed?<MenuUnfoldOutlined/>:<MenuFoldOutlined/>}</button>;
}

/** Collapse toggle + page title with a "Welcome back" line, shown at the left of the navbar. */
export function TopbarGreeting({title}:{title:string}){
 const user=useContext(CurrentUserContext);
 const name=(user?.name??'').replace(/^Dr\.?\s+/i,'Dr. ').trim();
 return <div className="hms-topbar-start"><SidebarCollapseToggle/><div className="hms-greeting"><strong>{title}</strong><span>Welcome back{name?`, ${name}`:''} <span aria-hidden="true">👋</span></span></div></div>;
}
