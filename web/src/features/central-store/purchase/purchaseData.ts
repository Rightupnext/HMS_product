// Illustrative procurement records. Currency and estimated costs are demonstration values.
import {fmtDate,fmtTime,storeItems} from '../storeData';

export type Priority='Normal'|'Urgent'|'Emergency';
export type Activity={at:string;activity:string;staff:string;details:string};

export type PrStatus='Draft'|'Submitted'|'Under Review'|'Approved'|'Converted to PO'|'Rejected'|'Cancelled';
export type PrSource='Low Stock'|'Department Requirement'|'Manual Request';
export type PrLine={itemId:string;requested:number;approved?:number;unitCost?:number;remarks:string};
export type PurchaseRequest={id:string;date:string;requiredBy:string;requestedBy:string;priority:Priority;source:PrSource;remarks:string;status:PrStatus;items:PrLine[];review?:string;linkedPo?:string;activity:Activity[]};

export type PoStatus='Draft'|'Pending Approval'|'Approved'|'Sent to Vendor'|'Partially Received'|'Fully Received'|'Cancelled';
export type PoLine={itemId:string;ordered:number;unitPrice:number;discount:number;taxPct:number};
export type PurchaseOrder={id:string;date:string;vendor:string;linkedPr?:string;expected:string;location:string;paymentTerms:string;notes:string;status:PoStatus;items:PoLine[];activity:Activity[]};


export const priorities:Priority[]=['Normal','Urgent','Emergency'];
export const prSources:PrSource[]=['Low Stock','Department Requirement','Manual Request'];
export const prStatuses:PrStatus[]=['Draft','Submitted','Under Review','Approved','Converted to PO','Rejected','Cancelled'];
export const poStatuses:PoStatus[]=['Draft','Pending Approval','Approved','Sent to Vendor','Partially Received','Fully Received','Cancelled'];
export const vendors=['MedSupply Distributors','HealthCare Suppliers'];
export const receivingStores=['Central Store'];
export const defaultTaxPct=5;

export const prColor:Record<PrStatus,string>={Draft:'default',Submitted:'blue','Under Review':'purple',Approved:'cyan','Converted to PO':'green',Rejected:'red',Cancelled:'default'};
export const poColor:Record<PoStatus,string>={Draft:'default','Pending Approval':'purple',Approved:'cyan','Sent to Vendor':'blue','Partially Received':'gold','Fully Received':'green',Cancelled:'default'};

const act=(at:string,activity:string,staff:string,details:string):Activity=>({at,activity,staff,details});
const SM='Store Manager';

export const seedPrs:PurchaseRequest[]=[
 {id:'PR-2026-0094',date:'2026-10-28',requiredBy:'2026-10-30',requestedBy:SM,priority:'Urgent',source:'Low Stock',remarks:'Replenish consumables after stock and department review.',status:'Approved',review:'Approved · Store Manager · 28 Oct 2026, 11:00 · Demo',items:[{itemId:'ST-001',requested:100,approved:100,unitCost:20,remarks:'Replenishment'},{itemId:'ST-003',requested:20,approved:20,unitCost:300,remarks:'Department demand'}],activity:[act('2026-10-28T09:00','Draft saved',SM,'Request created; stock unchanged.'),act('2026-10-28T09:20','Submitted',SM,'Sent for review.'),act('2026-10-28T11:00','Approved',SM,'100 packs and 20 boxes approved.')]},
 {id:'PR-2026-0093',date:'2026-10-28',requiredBy:'2026-10-31',requestedBy:SM,priority:'Normal',source:'Manual Request',remarks:'Dressing stock for next week.',status:'Draft',items:[{itemId:'ST-005',requested:25,remarks:'Replace expired batch'}],activity:[act('2026-10-28T10:10','Draft saved',SM,'Request created; stock unchanged.')]},
 {id:'PR-2026-0092',date:'2026-10-28',requiredBy:'2026-10-30',requestedBy:SM,priority:'Urgent',source:'Department Requirement',remarks:'ICU and ward requirement review.',status:'Submitted',items:[{itemId:'ST-002',requested:40,unitCost:35,remarks:'Out of stock'},{itemId:'ST-001',requested:50,unitCost:20,remarks:'Ward demand'}],activity:[act('2026-10-28T08:30','Draft saved',SM,'Request created; stock unchanged.'),act('2026-10-28T08:45','Submitted',SM,'Sent for review.')]},
 {id:'PR-2026-0091',date:'2026-10-25',requiredBy:'2026-10-30',requestedBy:SM,priority:'Urgent',source:'Low Stock',remarks:'Replenish syringes and gloves.',status:'Converted to PO',linkedPo:'PO-2026-0087',review:'Approved · Store Manager · 25 Oct 2026, 15:00 · Demo',items:[{itemId:'ST-001',requested:100,approved:100,unitCost:20,remarks:'Replenishment'},{itemId:'ST-003',requested:20,approved:20,unitCost:300,remarks:'Replenishment'}],activity:[act('2026-10-25T10:00','Draft saved',SM,'Request created; stock unchanged.'),act('2026-10-25T10:20','Submitted',SM,'Sent for review.'),act('2026-10-25T15:00','Approved',SM,'100 packs and 20 boxes approved.'),act('2026-10-26T09:30','Converted to PO',SM,'Linked to PO-2026-0087.')]},
 {id:'PR-2026-0090',date:'2026-10-25',requiredBy:'2026-10-28',requestedBy:SM,priority:'Normal',source:'Low Stock',remarks:'Normal saline replenishment.',status:'Converted to PO',linkedPo:'PO-2026-0088',review:'Approved · Store Manager · 25 Oct 2026, 12:00 · Demo',items:[{itemId:'ST-002',requested:40,approved:40,unitCost:35,remarks:'Replenishment'}],activity:[act('2026-10-25T09:00','Draft saved',SM,'Request created; stock unchanged.'),act('2026-10-25T09:10','Submitted',SM,'Sent for review.'),act('2026-10-25T12:00','Approved',SM,'40 bottles approved.'),act('2026-10-25T14:00','Converted to PO',SM,'Linked to PO-2026-0088.')]},
 {id:'PR-2026-0089',date:'2026-10-25',requiredBy:'2026-10-29',requestedBy:SM,priority:'Normal',source:'Manual Request',remarks:'Additional copy paper.',status:'Rejected',review:'Rejected · Store Manager · 25 Oct 2026, 16:00 · Demo',items:[{itemId:'ST-004',requested:50,unitCost:250,remarks:'Office use'}],activity:[act('2026-10-25T11:00','Draft saved',SM,'Request created; stock unchanged.'),act('2026-10-25T11:05','Submitted',SM,'Sent for review.'),act('2026-10-25T16:00','Rejected',SM,'Current stock is above reorder level.')]}
];

export const seedPos:PurchaseOrder[]=[
 {id:'PO-2026-0090',date:'2026-10-28',vendor:'HealthCare Suppliers',expected:'2026-11-02',location:'Central Store',paymentTerms:'Not configured',notes:'Manual order for stationery.',status:'Pending Approval',items:[{itemId:'ST-004',ordered:50,unitPrice:250,discount:0,taxPct:defaultTaxPct}],activity:[act('2026-10-28T10:30','Draft saved',SM,'Manual PO created.'),act('2026-10-28T10:40','Submitted for approval',SM,'Awaiting authorised approval.')]},
 {id:'PO-2026-0089',date:'2026-10-28',vendor:'MedSupply Distributors',expected:'2026-10-31',location:'Central Store',paymentTerms:'Not configured',notes:'Replace expired gauze batch.',status:'Draft',items:[{itemId:'ST-005',ordered:30,unitPrice:45,discount:0,taxPct:defaultTaxPct}],activity:[act('2026-10-28T10:00','Draft saved',SM,'Manual PO created.')]},
 {id:'PO-2026-0088',date:'2026-10-25',vendor:'HealthCare Suppliers',linkedPr:'PR-2026-0090',expected:'2026-10-28',location:'Central Store',paymentTerms:'Not configured',notes:'Deliver normal saline to Central Store.',status:'Sent to Vendor',items:[{itemId:'ST-002',ordered:40,unitPrice:35,discount:0,taxPct:defaultTaxPct}],activity:[act('2026-10-25T14:00','PO approved',SM,'Authorized approval recorded.'),act('2026-10-25T14:30','Sent to Vendor',SM,'Order history retained.')]},
 {id:'PO-2026-0087',date:'2026-10-26',vendor:'MedSupply Distributors',linkedPr:'PR-2026-0091',expected:'2026-10-30',location:'Central Store',paymentTerms:'Not configured',notes:'Deliver approved consumables to Central Store.',status:'Sent to Vendor',items:[{itemId:'ST-001',ordered:100,unitPrice:20,discount:0,taxPct:defaultTaxPct},{itemId:'ST-003',ordered:20,unitPrice:300,discount:0,taxPct:defaultTaxPct}],activity:[act('2026-10-26T10:00','PO approved',SM,'Authorized approval recorded.'),act('2026-10-26T10:30','Sent to Vendor',SM,'Order history retained.'),act('2026-10-27T11:00','Partial receipt posted',SM,'GRN-2026-0049; 30 packs and 5 boxes accepted.'),act('2026-10-28T09:00','Delivery recorded',SM,'GRN-2026-0054 awaiting verification.')]}
];


// Calculations
export const itemOf=(id:string)=>storeItems.find(i=>i.id===id);
export const unitOf=(id:string)=>itemOf(id)?.unit.toLowerCase()??'';
export const money=(n:number)=>'₹'+n.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
export const fmtStamp=(at:string)=>`${fmtDate(at).split(' ').slice(0,2).join(' ')} · ${fmtTime(at)}`;
export const fmtFull=(at:string)=>`${fmtDate(at)}, ${fmtTime(at)}`;
export const nowStamp=()=>{const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16)};
export function nextId(prefix:string,ids:string[]){const n=Math.max(0,...ids.map(id=>Number(id.split('-').at(-1))||0))+1;return `${prefix}-2026-${n.toString().padStart(4,'0')}`}
export function qtyText(parts:{itemId:string;qty:number}[]){const shown=parts.filter(p=>p.qty>0);return shown.length?shown.map(p=>`${p.qty} ${unitOf(p.itemId)}`).join(' + '):'0'}

export const prCost=(l:PrLine)=>l.unitCost==null?undefined:(l.approved??l.requested)*l.unitCost;
export function prTotal(lines:PrLine[]){const costs=lines.map(prCost);return {total:costs.reduce<number>((n,c)=>n+(c??0),0),unknown:costs.some(c=>c==null)}}

export const lineNet=(l:PoLine)=>Math.max(0,l.ordered*l.unitPrice-l.discount);
export const lineTax=(l:PoLine)=>lineNet(l)*l.taxPct/100;
export const lineTotal=(l:PoLine)=>lineNet(l)+lineTax(l);
export function poTotals(lines:PoLine[]){const subtotal=lines.reduce((n,l)=>n+l.ordered*l.unitPrice,0),discount=lines.reduce((n,l)=>n+l.discount,0),tax=lines.reduce((n,l)=>n+lineTax(l),0);return {subtotal,discount,tax,grand:subtotal-discount+tax}}
