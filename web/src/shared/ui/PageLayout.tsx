import React from 'react';
import {Button,Space} from 'antd';
import '../../features/patients/patient-styles.css';
import '../styles/front-office.css';

/** Root wrapper for every front-office screen; provides the shared tokens and spacing. */
export function FrontOfficePage({className,children}:{className?:string;children:React.ReactNode}){
 return <div className={'patient-suite '+(className??'')}>{children}</div>
}

/** Buttons aligned with the page heading (rendered by the app shell) on the right. */
export function PageActions({children}:{children:React.ReactNode}){
 return <div className="pm-page-actions"><Space className="pl-header-actions">{children}</Space></div>
}

export function StatTiles({items}:{items:[label:string,value:number|string][]}){
 return <div className="pl-stats" style={{gridTemplateColumns:`repeat(${items.length},minmax(0,1fr))`}}>{items.map(([l,v])=><div key={l}><span>{l}</span><strong>{v}</strong></div>)}</div>
}

/** Grey filter strip. Shows a "Clear filters" link while any filter is active. */
export function FilterBar({active,onClear,children}:{active?:boolean;onClear?:()=>void;children:React.ReactNode}){
 return <div className="pl-filters op-filters">{children}{active&&onClear&&<Button type="link" onClick={onClear}>Clear filters</Button>}</div>
}

/** Text link styled for table cells, e.g. a patient name that opens the profile. */
export function LinkCell({onClick,children}:{onClick:()=>void;children:React.ReactNode}){
 return <button type="button" className="pl-name" onClick={onClick}>{children}</button>
}
