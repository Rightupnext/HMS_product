// Illustrative central store records from the supplied designs. Not live store data.
export let storeToday='2026-10-28';
export function setStoreToday(today:string){storeToday=today}
export type BatchStatus='Active'|'Near Expiry'|'Expired'|'Depleted';
export type StockStatus='In Stock'|'Low Stock'|'Out of Stock';
export type StoreBatch={id:string;itemId:string;received:number;accepted:number;available:number;expiry:string;manufactured?:string;supplier:string;grn:string;grnPosted:string;location:string;blocked?:boolean};
// Master fields beyond the stock settings are optional so older saved records still load.
export type StoreItem={id:string;name:string;category:string;unit:string;minimum:number;reorder:number;location:string;batchTracked:boolean;stockWithoutBatch?:number;type?:string;manufacturer?:string;description?:string;storage?:string;hsn?:string;taxPct?:number;purchaseUnit?:string;expiryTracked?:boolean;active?:boolean;preferredVendor?:string;maximum?:number;remarks?:string;createdBy?:string;createdAt?:string;updatedBy?:string;updatedAt?:string};
export type StoreCategory={id:string;name:string;description:string;active:boolean;createdBy:string;createdAt:string;updatedBy:string;updatedAt:string};
export type MovementType='Stock Receipt (GRN)'|'Stock Issue'|'Issue Return'|'Stock Adjustment';
// id keeps posting idempotent; no is the displayed movement number.
export type StockMovement={id:string;no:string;batch?:string;expiry?:string;location?:string;sourceRef?:string;itemId:string;at:string;type:MovementType;reference:string;qtyIn:number;qtyOut:number;balance:number;by:string;source:string;remarks:string};

// Active category names used by filters and pickers; kept in step with the category master.
export const storeCategories=['Consumables','IV Supplies','Stationery','Dressings','General Supplies'];
export const storeLocations=['Central Store'];
export const movementTypes:MovementType[]=['Stock Receipt (GRN)','Stock Issue','Issue Return','Stock Adjustment'];

export const storeItems:StoreItem[]=[
 {id:'ST-001',name:'10 ml Syringes',category:'Consumables',unit:'Packs',minimum:40,reorder:60,location:'Central Store',batchTracked:true,expiryTracked:true,type:'Medical Consumable',description:'10 ml syringes maintained and issued in packs.',remarks:'Preserve existing batch and transaction references.',active:true,createdBy:'Store Administrator',createdAt:'2026-10-01T09:00',updatedBy:'Store Manager',updatedAt:'2026-10-28T10:00'},
 {id:'ST-002',name:'Normal Saline 500 ml',category:'IV Supplies',unit:'Bottles',minimum:20,reorder:40,location:'Central Store',batchTracked:true,expiryTracked:true,type:'Medical Consumable',description:'Normal saline 500 ml IV bottles.',active:true,createdBy:'Store Administrator',createdAt:'2026-10-01T09:00',updatedBy:'Store Manager',updatedAt:'2026-10-28T10:00'},
 {id:'ST-003',name:'Surgical Gloves',category:'Consumables',unit:'Boxes',minimum:50,reorder:75,location:'Central Store',batchTracked:true,expiryTracked:true,type:'Surgical Supply',description:'Disposable surgical gloves, boxed.',active:true,createdBy:'Store Administrator',createdAt:'2026-10-01T09:00',updatedBy:'Store Manager',updatedAt:'2026-10-28T10:00'},
 {id:'ST-004',name:'A4 Copy Paper',category:'Stationery',unit:'Reams',minimum:20,reorder:30,location:'Central Store',batchTracked:false,stockWithoutBatch:80,expiryTracked:false,type:'General Supply',description:'A4 copy paper for records and printing.',active:true,createdBy:'Store Administrator',createdAt:'2026-10-01T09:00',updatedBy:'Store Manager',updatedAt:'2026-10-28T10:00'},
 {id:'ST-005',name:'Sterile Gauze',category:'Dressings',unit:'Packs',minimum:15,reorder:25,location:'Central Store',batchTracked:true,expiryTracked:true,type:'Medical Consumable',description:'Sterile gauze packs for dressings.',active:true,createdBy:'Store Administrator',createdAt:'2026-10-01T09:00',updatedBy:'Store Manager',updatedAt:'2026-10-28T10:00'},
 {id:'ST-006',name:'Plastic Measuring Jug',category:'General Supplies',unit:'Pieces',minimum:0,reorder:0,location:'Central Store',batchTracked:false,stockWithoutBatch:0,expiryTracked:false,type:'General Supply',description:'Reusable plastic measuring jug.',active:true,createdBy:'Store Administrator',createdAt:'2026-10-01T09:00',updatedBy:'Store Manager',updatedAt:'2026-10-28T10:00'}
];
export const storeCategoryMaster:StoreCategory[]=[
 {id:'CAT-001',name:'Consumables',description:'Routine disposable medical and surgical supplies.',active:true,createdBy:'Store Administrator',createdAt:'2026-10-01T09:00',updatedBy:'Store Manager',updatedAt:'2026-10-28T10:00'},
 {id:'CAT-002',name:'IV Supplies',description:'Intravenous fluids and related supplies.',active:true,createdBy:'Store Administrator',createdAt:'2026-10-01T09:00',updatedBy:'Store Manager',updatedAt:'2026-10-28T10:00'},
 {id:'CAT-003',name:'Stationery',description:'Paper and approved office supplies.',active:true,createdBy:'Store Administrator',createdAt:'2026-10-01T09:00',updatedBy:'Store Manager',updatedAt:'2026-10-28T10:00'},
 {id:'CAT-004',name:'Dressings',description:'Wound-care and dressing supplies.',active:true,createdBy:'Store Administrator',createdAt:'2026-10-01T09:00',updatedBy:'Store Manager',updatedAt:'2026-10-28T10:00'},
 {id:'CAT-005',name:'General Supplies',description:'Other approved general store items.',active:true,createdBy:'Store Administrator',createdAt:'2026-10-01T09:00',updatedBy:'Store Manager',updatedAt:'2026-10-28T10:00'}
];
export const isActiveItem=(i:StoreItem)=>i.active!==false;
export type StoreVendor={id:string;name:string;type:string;description:string;contact:string;phone:string;altPhone:string;email:string;website:string;address1:string;address2:string;city:string;state:string;postal:string;country:string;gstin:string;pan:string;paymentTerms:string;remarks:string;active:boolean;createdBy:string;createdAt:string;updatedBy:string;updatedAt:string};
export type StoreLocationRecord={id:string;name:string;type:string;description:string;building:string;floor:string;room:string;notes:string;parent:string;storage:string;restrictions:string;active:boolean;createdBy:string;createdAt:string;updatedBy:string;updatedAt:string};
const vendorBase={description:'',altPhone:'',website:'',address1:'',address2:'',state:'Tamil Nadu',postal:'',country:'India',gstin:'',pan:'',paymentTerms:'Not configured',remarks:'',createdBy:'Store Administrator',createdAt:'2026-10-01T09:00',updatedBy:'Store Manager',updatedAt:'2026-10-28T10:00'};
// Contact details and master codes are fictional design examples.
export const storeVendorMaster:StoreVendor[]=[
 {...vendorBase,id:'VEN-001',name:'MedSupply Distributors',type:'Medical Supplies',description:'Hospital consumables supplier.',contact:'Kavitha Menon',phone:'9876504201',email:'orders@medsupply.example',address1:'24 Nehru Street',address2:'Ram Nagar',city:'Coimbatore',postal:'641009',remarks:'Use the existing vendor record for future purchases.',active:true},
 {...vendorBase,id:'VEN-002',name:'HealthCare Suppliers',type:'General Supplies',description:'General hospital supplies and IV fluids.',contact:'Arun Nair',phone:'9876504202',email:'store@healthcare.example',city:'Coimbatore',active:true},
 {...vendorBase,id:'VEN-003',name:'CareBridge Office Supplies',type:'General Supplies',description:'Stationery and office supplies.',contact:'Meena Rao',phone:'9876504203',email:'sales@carebridge.example',city:'Salem',active:false},
 {...vendorBase,id:'VEN-004',name:'Vertex Surgical Traders',type:'Surgical Supplies',description:'Surgical gloves and theatre consumables.',contact:'S. Prakash',phone:'9876504204',email:'orders@vertex.example',city:'Erode',active:true}
];
const locationBase={description:'',room:'',notes:'',parent:'',storage:'',restrictions:'',createdBy:'Store Administrator',createdAt:'2026-10-01T09:00',updatedBy:'Store Manager',updatedAt:'2026-10-28T10:00'};
export const storeLocationMaster:StoreLocationRecord[]=[
 {...locationBase,id:'LOC-001',name:'Central Store',type:'Central Store',description:'Main receiving and issue store.',building:'Block A',floor:'Ground',room:'CS-01',notes:'Hospital Central Store receiving area.',storage:'Follow each item\'s approved storage requirements.',restrictions:'Authorized store staff only.',active:true},
 {...locationBase,id:'LOC-002',name:'Bulk Supplies Room',type:'Storage Room',description:'Overflow storage for bulk consumables.',building:'Block A',floor:'Ground',active:true},
 {...locationBase,id:'LOC-003',name:'Archive Store',type:'Storage Room',description:'Former stationery archive.',building:'Block C',floor:'Ground',active:false}
];

export const storeBatches:StoreBatch[]=[
 {id:'SY-026',itemId:'ST-001',received:100,accepted:100,available:25,expiry:'2028-03-31',supplier:'MedSupply Distributors · Demo',grn:'GRN-2026-0048',grnPosted:'2026-10-24',location:'Central Store'},
 {id:'NS-118',itemId:'ST-002',received:60,accepted:60,available:0,expiry:'2027-08-31',supplier:'HealthCare Suppliers · Demo',grn:'GRN-2026-0031',grnPosted:'2026-08-12',location:'Central Store'},
 {id:'SG-024',itemId:'ST-003',received:150,accepted:150,available:120,expiry:'2026-11-15',supplier:'HealthCare Suppliers · Demo',grn:'GRN-2026-0042',grnPosted:'2026-09-20',location:'Central Store'},
 {id:'GZ-011',itemId:'ST-005',received:40,accepted:40,available:10,expiry:'2026-09-30',supplier:'MedSupply Distributors · Demo',grn:'GRN-2026-0019',grnPosted:'2026-06-04',location:'Central Store'}
];

export const storeMovements:StockMovement[]=[
 {id:'MV-0',no:'MOV-2026-0301',batch:'SG-024',expiry:'2026-11-15',location:'Central Store',itemId:'ST-003',at:'2026-10-23T09:00',type:'Stock Receipt (GRN)',reference:'GRN-2026-0047',qtyIn:125,qtyOut:0,balance:125,by:'R. Meena',source:'HealthCare Suppliers · Demo · Batch SG-024',remarks:'125 boxes accepted and posted from the confirmed GRN.'},
 {id:'MV-1',no:'MOV-2026-0299',batch:'SY-026',expiry:'2028-03-31',location:'Central Store',itemId:'ST-001',at:'2026-10-24T09:00',type:'Stock Receipt (GRN)',reference:'GRN-2026-0048',qtyIn:100,qtyOut:0,balance:100,by:'Store Manager',source:'MedSupply Distributors · Demo · Batch SY-026',remarks:'Received and accepted in full.'},
 {id:'MV-2',no:'MOV-2026-0307',batch:'SY-026',location:'Central Store',sourceRef:'IND-2026-0142',itemId:'ST-001',at:'2026-10-25T10:00',type:'Stock Issue',reference:'ISS-2026-0118',qtyIn:0,qtyOut:80,balance:20,by:'Store Manager',source:'ICU · Issue against approved department indents',remarks:'Issued against approved indent.'},
 {id:'MV-4',no:'MOV-2026-0308',batch:'SG-024',location:'Central Store',sourceRef:'IND-2026-0142',itemId:'ST-003',at:'2026-10-25T10:00',type:'Stock Issue',reference:'ISS-2026-0118',qtyIn:0,qtyOut:10,balance:115,by:'Store Manager',source:'ICU · Indent IND-2026-0142 · Batch SG-024',remarks:'10 boxes issued against the approved indent.'},
 {id:'MV-3',no:'MOV-2026-0310',batch:'SY-026',location:'Central Store',sourceRef:'ISS-2026-0117',itemId:'ST-001',at:'2026-10-26T14:00',type:'Issue Return',reference:'IRT-2026-0019',qtyIn:5,qtyOut:0,balance:25,by:'Store Manager',source:'General Ward · Return against ISS-2026-0117',remarks:'Inspected and confirmed unused packs.'},
 {id:'MV-5',no:'MOV-2026-0313',batch:'SG-025',expiry:'2027-11-30',location:'Central Store',sourceRef:'PO-2026-0087',itemId:'ST-003',at:'2026-10-27T11:00',type:'Stock Receipt (GRN)',reference:'GRN-2026-0049',qtyIn:5,qtyOut:0,balance:120,by:'Store Manager',source:'MedSupply Distributors · Demo · Batch SG-025',remarks:'5 boxes accepted and posted from the confirmed GRN. No rejected goods included.'}
];

export const dashboardSummary={totalItems:248,pendingIndents:6,openPurchaseOrders:3,pendingGrns:2,normal:237,low:8,out:3};

export type PendingTask={id:string;kind:string;source:string;status:'Pending'|'Awaiting Approval';date:string};
export const pendingTasks:PendingTask[]=[
 {id:'IND-2026-0142',kind:'Department Indent',source:'ICU',status:'Pending',date:'2026-10-28'},
 {id:'IND-2026-0143',kind:'Department Indent',source:'General Ward',status:'Pending',date:'2026-10-28'},
 {id:'GRN-2026-0051',kind:'Goods Receipt',source:'HealthCare Suppliers',status:'Awaiting Approval',date:'2026-10-27'}
];

export type AttentionItem={itemId:string;title:string;detail:string;action:'View Stock'|'Review Batch';batchId?:string};
export const attentionItems:AttentionItem[]=[
 {itemId:'ST-001',title:'10 ml Syringes',detail:'25 packs remaining; below minimum stock.',action:'View Stock'},
 {itemId:'ST-002',title:'Normal Saline 500 ml',detail:'Out of stock; reorder required.',action:'View Stock'},
 {itemId:'ST-003',title:'Surgical Gloves',detail:'Batch SG-024 expires on 15 Nov 2026.',action:'Review Batch',batchId:'SG-024'}
];

const nearExpiryDays=30;
const dayMs=86400000;
export function batchStatus(b:StoreBatch):BatchStatus{if(b.expiry<storeToday)return 'Expired';if(b.available<=0)return 'Depleted';return (Date.parse(b.expiry)-Date.parse(storeToday))/dayMs<=nearExpiryDays?'Near Expiry':'Active'}
export const itemBatches=(itemId:string)=>storeBatches.filter(b=>b.itemId===itemId);
// Available stock excludes expired or blocked batches.
export function saleable(item:StoreItem){return item.batchTracked?itemBatches(item.id).filter(b=>!b.blocked&&batchStatus(b)!=='Expired').reduce((n,b)=>n+b.available,0):item.stockWithoutBatch??0}
export function held(item:StoreItem){return itemBatches(item.id).filter(b=>b.blocked||batchStatus(b)==='Expired').reduce((n,b)=>n+b.available,0)}
export function stockStatus(item:StoreItem):StockStatus{const q=saleable(item);return q<=0?'Out of Stock':q<item.minimum?'Low Stock':'In Stock'}
export function expiryStatus(item:StoreItem){
 if(!item.batchTracked)return {label:'Not applicable',kind:'none' as const};
 const batches=itemBatches(item.id);
 const expired=batches.find(b=>batchStatus(b)==='Expired'&&b.available>0);
 if(expired&&saleable(item)<=0)return {label:'Expired',date:expired.expiry,kind:'expired' as const};
 if(saleable(item)<=0)return {label:'No stock',kind:'none' as const};
 const near=batches.find(b=>batchStatus(b)==='Near Expiry');
 if(near)return {label:'Near Expiry',date:near.expiry,kind:'near' as const};
 return {label:'Valid batches',kind:'valid' as const};
}
export const fmtDate=(iso:string)=>new Date(iso.slice(0,10)+'T00:00').toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'});
export const fmtTime=(iso:string)=>iso.slice(11,16);
export const pad2=(n:number)=>n.toString().padStart(2,'0');
export function nextMovementNo(){const n=Math.max(313,...storeMovements.map(m=>Number(m.no.split('-').at(-1))||0))+1;return `MOV-2026-${n.toString().padStart(4,'0')}`}
// Ledger labels used by the Stock Movement screens.
export const ledgerTypes=['GRN Receipt','Stock Issue','Accepted Issue Return','Stock Adjustment In','Stock Adjustment Out'] as const;
export type LedgerType=typeof ledgerTypes[number];
export const ledgerType=(m:StockMovement):LedgerType=>m.type==='Stock Receipt (GRN)'?'GRN Receipt':m.type==='Issue Return'?'Accepted Issue Return':m.type==='Stock Adjustment'?(m.qtyIn>0?'Stock Adjustment In':'Stock Adjustment Out'):'Stock Issue';
