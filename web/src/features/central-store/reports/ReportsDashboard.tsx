import {Button,Card} from 'antd';
import type {StoreNav,StoreView} from '../CentralStoreWorkspace';

export const reportCatalog:{view:StoreView;title:string;description:string}[]=[
 {view:'report-stock',title:'Stock Statement',description:'Opening, movement and closing balances by item.'},
 {view:'report-grn',title:'GRN Reports',description:'Deliveries, accepted stock, quarantine and receipt approvals.'},
 {view:'report-purchase',title:'Purchase Report',description:'Purchase orders, accepted receipts and outstanding quantities.'},
 {view:'report-vendor',title:'Vendor-wise Purchase Report',description:'Ordered, received and pending values grouped by supplier.'},
 {view:'report-issue',title:'Issue Report',description:'Confirmed item issues and department supply records.'},
 {view:'report-ageing',title:'Stock Ageing Report',description:'Receipt age, ageing buckets and separate batch expiry risks.'},
 {view:'report-consumption',title:'Consumption Analysis',description:'Net recorded issues, usage rates and department supply patterns.'}
];

export default function ReportsDashboard({go}:{go:StoreNav}){
 return <div className="cs-stack">
  <h2 className="cs-section-title cs-no-top">Choose a report</h2>
  {reportCatalog.map(r=><Card key={r.view} className="cs-card cs-report-choice"><div><h3>{r.title}</h3><p className="cs-caption">{r.description}</p></div><Button onClick={()=>go({view:r.view})}>Open Report</Button></Card>)}
  <p className="cs-caption">Choose a report, set its filters and generate it. Review and produce documents from the shared Report Output / Preview.</p>
 </div>
}
