// Consumption analysis: recorded net usage = confirmed issues − accepted returns.
// It is a normalized issue rate, not verified clinical consumption.
import dayjs from 'dayjs';
import {fmtDate,storeItems,storeMovements,storeToday,type StockMovement} from '../storeData';
import {isAcceptedReturn,isConfirmed,type IssueReturn,type StockIssue} from '../transactions/txData';
import {daysBetween,defaultStockFilters,stockStatement,unitOf} from './reportData';

export type ConsumptionFilters={from:string;to:string;store:string;category:string;itemId:string;department:string};
export const defaultConsumptionFilters:ConsumptionFilters={from:'2026-10-01',get to(){return storeToday},store:'Central Store',category:'All categories',itemId:'All items',department:'All departments'};
export const inclusiveDays=(f:{from:string;to:string})=>daysBetween(f.from,f.to)+1;
const round2=(n:number)=>Math.round(n*100)/100;
export const monthlyRate=(qty:number,days:number)=>days>0?round2(qty/days*30):0;
export const consumptionFilterText=(f:ConsumptionFilters)=>`Date Range: ${dayjs(f.from).format('DD')}–${fmtDate(f.to)} · Store: ${f.store} · Item Category: ${f.category} · Item: ${f.itemId==='All items'?'All items':`${storeItems.find(i=>i.id===f.itemId)?.name} / ${f.itemId}`} · Department: ${f.department}`;
export const periodLabel=(f:{from:string;to:string})=>`${dayjs(f.from).format('DD')}–${fmtDate(f.to)}`;

type Usage={itemId:string;department:string;issued:number;returned:number;refs:string[]};
const inScope=(f:ConsumptionFilters,itemId:string,department:string)=>(f.department==='All departments'||department===f.department)&&(f.itemId==='All items'||itemId===f.itemId)&&(f.category==='All categories'||storeItems.find(i=>i.id===itemId)?.category===f.category);
/** Confirmed issue lines and accepted returns in the period, per department and item. */
export function usage(issues:StockIssue[],returns:IssueReturn[],f:ConsumptionFilters,from=f.from,to=f.to):Usage[]{
 const map=new Map<string,Usage>();
 const row=(department:string,itemId:string)=>{const key=department+'|'+itemId;const r=map.get(key)??{itemId,department,issued:0,returned:0,refs:[]};map.set(key,r);return r};
 issues.filter(i=>isConfirmed(i)&&i.date>=from&&i.date<=to).forEach(i=>i.lines.filter(l=>l.qty>0&&inScope(f,l.itemId,i.department)).forEach(l=>{const r=row(i.department,l.itemId);r.issued+=l.qty;if(!r.refs.includes(i.id))r.refs.push(i.id)}));
 returns.filter(r=>isAcceptedReturn(r)&&(r.verifiedAt??r.date).slice(0,10)>=from&&(r.verifiedAt??r.date).slice(0,10)<=to).forEach(ret=>ret.lines.filter(l=>inScope(f,l.itemId,ret.department)).forEach(l=>{const r=row(ret.department,l.itemId);r.returned+=l.qty;if(!r.refs.includes(ret.id))r.refs.push(ret.id)}));
 return [...map.values()];
}
const sumItem=(rows:Usage[],itemId:string)=>rows.filter(r=>r.itemId===itemId).reduce((a,r)=>({issued:a.issued+r.issued,returned:a.returned+r.returned}),{issued:0,returned:0});

export type ConsumptionRow={itemId:string;name:string;unit:string;opening:number;received:number;issued:number;returned:number;net:number;closing:number;average:number;sources:StockMovement[]};
/** Store opening / receipts / closing come from the stock ledger; usage comes from confirmed issues in the selected department scope. */
export function consumptionRows(issues:StockIssue[],returns:IssueReturn[],f:ConsumptionFilters):ConsumptionRow[]{
 const days=inclusiveDays(f),use=usage(issues,returns,f);
 return stockStatement({...defaultStockFilters,store:f.store,category:f.category,itemId:f.itemId,opening:f.from,asOf:f.to}).map(s=>{
  const u=sumItem(use,s.itemId),net=Math.max(0,u.issued-u.returned);
  return {itemId:s.itemId,name:s.name,unit:s.unit,opening:s.opening,received:s.received,issued:u.issued,returned:u.returned,net,closing:s.closing,average:monthlyRate(net,days),sources:s.sources};
 }).filter(r=>r.issued||r.returned||r.received||r.sources.length);
}
export const usageFormula=(r:ConsumptionRow,days:number)=>`Recorded net usage = ${r.issued} confirmed issue ${r.unit} − ${r.returned} accepted return ${r.unit} = ${r.net} ${r.unit}. Average = ${r.net} ÷ ${days} inclusive days × 30 = ${r.average} ${r.unit} per 30-day month. This is a normalized issue rate, not verified clinical consumption.`;
export const sourceLine=(rows:ConsumptionRow[])=>rows.map(r=>`${r.sources.map(m=>`${m.reference.replace(/-2026/,'')} ${m.qtyIn?'+'+m.qtyIn:'−'+m.qtyOut}`).join('; ')||'No posted movements'}. Closing = ${r.closing} ${r.unit}`).join(' · ');
export const itemMovements=(itemId:string,f:ConsumptionFilters)=>storeMovements.filter(m=>m.itemId===itemId&&(m.location??'Central Store')===f.store&&m.at.slice(0,10)>=f.from&&m.at.slice(0,10)<=f.to).sort((a,b)=>a.at.localeCompare(b.at));

export type MonthRow={key:string;label:string;days:number;parts:{itemId:string;issued:number;returned:number;net:number;average:number}[]};
export function monthlyUsage(issues:StockIssue[],returns:IssueReturn[],f:ConsumptionFilters):MonthRow[]{
 const months:string[]=[];for(let m=dayjs(f.from).startOf('month');!m.isAfter(dayjs(f.to),'month');m=m.add(1,'month'))months.push(m.format('YYYY-MM'));
 return months.map(key=>{
  const start=`${key}-01`,end=dayjs(start).endOf('month').format('YYYY-MM-DD'),from=f.from>start?f.from:start,to=f.to<end?f.to:end,days=inclusiveDays({from,to});
  const use=usage(issues,returns,f,from,to),ids=[...new Set(use.map(u=>u.itemId))];
  const partial=from!==start||to!==end;
  return {key,label:`${dayjs(start).format('MMM YYYY')}${partial?` · ${from.slice(8)}–${to.slice(8)}`:''} (${days} days)`,days,parts:ids.map(itemId=>{const s=sumItem(use,itemId),net=Math.max(0,s.issued-s.returned);return {itemId,issued:s.issued,returned:s.returned,net,average:monthlyRate(net,days)}})};
 }).filter(m=>m.parts.length);
}
export const partsText=(parts:{itemId:string}[],key:'issued'|'returned'|'net'|'average')=>parts.length?parts.map(p=>`${(p as Record<string,number|string>)[key]} ${unitOf(p.itemId)}`).join(' + ')+(key==='average'?' / 30 days':''):'0';

export type DeptUsageRow={key:string;department:string;itemId:string;issued:number;returned:number;net:number};
export const deptUsage=(issues:StockIssue[],returns:IssueReturn[],f:ConsumptionFilters):DeptUsageRow[]=>usage(issues,returns,f).map(u=>({key:u.department+'|'+u.itemId,department:u.department,itemId:u.itemId,issued:u.issued,returned:u.returned,net:Math.max(0,u.issued-u.returned)})).sort((a,b)=>a.department.localeCompare(b.department)||a.itemId.localeCompare(b.itemId));
