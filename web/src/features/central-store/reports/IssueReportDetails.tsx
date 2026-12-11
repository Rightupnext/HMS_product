import {Button,Card,Empty,Space,Table} from 'antd';
import {ArrowLeftOutlined} from '@ant-design/icons';
import {fmtDate,storeItems} from '../storeData';
import {qtyText} from '../purchase/purchaseData';
import {InfoPanel} from '../purchase/purchaseUi';
import {fmtDateTime,isConfirmed,type IssueLine} from '../transactions/txData';
import type {TransactionStore} from '../transactions/useTransactionStore';
import {issueFilterText,returnState,returnsFor} from './issueAgeingReports';
import {unitOf,type ReportDoc} from './reportData';
import {ReportSummary} from './reportUi';
import {issueMeta,useIssueReport} from './IssueReport';
import type {StoreNav,StoreTarget} from '../CentralStoreWorkspace';

type Event={key:string;at:string;activity:string;user:string;effect:string;target:StoreTarget};

export default function IssueReportDetails({issueId,store,go}:{issueId?:string;store:TransactionStore;go:StoreNav}){
 const s=useIssueReport(),issue=store.issues.find(i=>i.id===issueId);
 if(!issue)return <Card className="cs-card"><Empty description="Issue not found in the report records."/><Button onClick={()=>go({view:'report-issue',reportTab:'summary'})}>Back to Issue Report</Button></Card>;
 const lines=issue.lines.filter(l=>l.qty>0),thisItem=(l:IssueLine)=>lines.filter(x=>x.itemId===l.itemId).reduce((n,x)=>n+x.qty,0);
 const remaining=(l:IssueLine)=>Math.max(0,(l.approved??0)-(l.previous??0)-thisItem(l));
 const returns=returnsFor(store.returns,[issue.id]),accepted=returns.filter(r=>r.status==='Accepted'||r.status==='Partially Accepted');
 const outstanding=[...new Map(lines.map(l=>[l.itemId,{itemId:l.itemId,qty:remaining(l)}])).values()].filter(x=>x.qty>0);
 const total=qtyText(lines.map(l=>({itemId:l.itemId,qty:l.qty})));
 const meta=issueMeta(s,lines.length);
 const returnContext=returns.length?`${returns.map(r=>`${r.id} ${r.status==='Pending Verification'?'pending verification':returnState(r)}`).join('; ')}.${accepted.length?'':' No accepted return posting.'}`:'No returns recorded against this issue.';
 const events:Event[]=[...issue.activity.map(a=>({key:a.at+a.activity,at:fmtDateTime(a.at),activity:a.activity,user:a.staff,effect:a.details,target:{view:'issue-details',issueId:issue.id} as StoreTarget})),
  ...returns.map(r=>({key:r.id,at:fmtDate(r.date),activity:`${r.id} / ${r.lines.map(l=>`${l.itemId} / ${l.qty} ${unitOf(l.itemId)}`).join(', ')}`,user:r.status==='Pending Verification'?'Verification pending':r.status==='Draft'?'Draft return':r.verifiedBy??r.receivedBy,effect:r.status==='Accepted'||r.status==='Partially Accepted'?'Accepted usable quantity returned to stock':'No usable-stock increase',target:{view:'return-details',returnId:r.id} as StoreTarget}))];
 const note=`Historical issue totals retain ${total}. Later returns remain separate records; only accepted usable returns affect inventory.`;
 const doc:ReportDoc={key:'issue-detail',title:`${issue.id} — Issue Transaction Details`,meta,filters:issueFilterText(s.applied),
  columns:[['line','Item / Batch'],['approved','Approved'],['previous','Previously Issued'],['issued','Newly Issued'],['remaining','Remaining'],['unit','Unit']].map(([key,title])=>({key,title})),
  rows:lines.map(l=>({line:`${l.itemId} / ${l.batch||'Untracked'}`,approved:l.approved??'—',previous:l.previous??'—',issued:l.qty,remaining:remaining(l),unit:unitOf(l.itemId)})),
  notes:[note,...events.map(e=>`${e.at} · ${e.activity} · ${e.user} · ${e.effect}`)]};
 return <div className="cs-stack">
  <Space wrap><Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'report-issue',reportTab:'summary'})}>Back to Issue Report</Button></Space>
  <ReportSummary meta={meta} filters={issueFilterText(s.applied)} onOutput={()=>go({view:'report-output',report:doc,reportBack:{view:'report-issue-details',issueId:issue.id}})}/>
  <InfoPanel title="Record and Reporting Context" rows={[
   ['Indent / Department',`${issue.indentId} / ${issue.department}`],
   ['Issue Date / User',`${fmtDate(issue.date)}, ${issue.time} / ${issue.issuedBy}`],
   ['Status',`${issue.status}${outstanding.length&&isConfirmed(issue)?` · ${outstanding.map(o=>`${o.qty} approved ${storeItems.find(i=>i.id===o.itemId)?.name.toLowerCase()} ${unitOf(o.itemId)}`).join(', ')} remain`:''}`],
   ['Return Context',returnContext]
  ]}/>
  <Card className="cs-card" title="Issued Items">
   <Table className="cs-table" rowKey={l=>l.itemId+l.batch} dataSource={lines} pagination={false} scroll={{x:760}} columns={[
    {title:'Item / Batch',render:(_:unknown,l:IssueLine)=><Button type="link" className="cs-underline" onClick={()=>go({view:'report-stock-item',itemId:l.itemId})}>{l.itemId} / {l.batch||'Untracked'}</Button>},
    {title:'Approved',render:(_:unknown,l:IssueLine)=>l.approved??'—'},
    {title:'Previously Issued',render:(_:unknown,l:IssueLine)=>l.previous??'—'},
    {title:'Newly Issued',dataIndex:'qty'},
    {title:'Remaining',render:(_:unknown,l:IssueLine)=>isConfirmed(issue)?remaining(l):'—'},
    {title:'Unit',render:(_:unknown,l:IssueLine)=>unitOf(l.itemId)}
   ]}/>
   <p className="cs-caption cs-table-note">{note}</p>
  </Card>
  <Card className="cs-card" title="Issue and Return History">
   <Table className="cs-table" rowKey="key" dataSource={events} pagination={false} scroll={{x:760}} columns={[
    {title:'Date / Time',render:(_:unknown,e:Event)=><Button type="link" className="cs-underline" onClick={()=>go(e.target)}>{e.at}</Button>},
    {title:'Activity / Reference',dataIndex:'activity'},{title:'Responsible User',dataIndex:'user'},{title:'Effect',dataIndex:'effect'}
   ]}/>
  </Card>
 </div>
}
