import {useState} from 'react';
import {Button,Card,Empty,Space} from 'antd';
import {ArrowLeftOutlined} from '@ant-design/icons';
import type {StoreVendor} from '../storeData';
import {InfoPanel} from '../purchase/purchaseUi';
import {notRecorded,type Dependents} from './masterData';
import type {MasterStore} from './useMasterStore';
import {masterCaption} from './ItemMasterList';
import {auditText} from './ItemDetails';
import {VendorStatusDialog} from './VendorList';
import type {StoreNav} from '../CentralStoreWorkspace';

export default function VendorDetails({vendor,store,deps,go}:{vendor?:StoreVendor;store:MasterStore;deps:Dependents;go:StoreNav}){
 const [open,setOpen]=useState(false);
 if(!vendor)return <Card className="cs-card"><Empty description="Vendor not found."/><Button onClick={()=>go({view:'supplier-master'})}>Back to Vendor Master</Button></Card>;
 const address=[vendor.address1,vendor.address2,vendor.city,[vendor.state,vendor.postal].filter(Boolean).join(' '),vendor.country].filter(Boolean).join(', ');
 const hasPos=deps.pos.some(p=>p.vendor===vendor.name);
 return <div className="cs-stack">
  <p className="cs-caption">{masterCaption}</p>
  <Space wrap><Button icon={<ArrowLeftOutlined aria-hidden="true"/>} onClick={()=>go({view:'supplier-master'})}>Back to Vendor Master</Button><Button onClick={()=>go({view:'vendor-edit',vendorId:vendor.id})}>Edit Vendor</Button><Button danger={vendor.active} onClick={()=>setOpen(true)}>{vendor.active?'Deactivate':'Reactivate'}</Button></Space>
  <InfoPanel title="Vendor Information" rows={[['Vendor code / Name',`${vendor.id} / ${vendor.name}`],['Vendor type / Description',`${notRecorded(vendor.type)} / ${notRecorded(vendor.description)}`],['Status',vendor.active?'Active':'Inactive']]}/>
  <InfoPanel title="Contact and Address" rows={[['Contact person / Phone',`${notRecorded(vendor.contact)} / ${notRecorded(vendor.phone)}`],['Email / Alternate phone / Website',`${notRecorded(vendor.email)} / ${notRecorded(vendor.altPhone)} / ${notRecorded(vendor.website)}`],['Address',address||'Not recorded']]}/>
  <InfoPanel title="Business and Audit" rows={[['GSTIN / PAN',`${notRecorded(vendor.gstin)} / ${notRecorded(vendor.pan)}`],['Payment terms',vendor.paymentTerms||'Not configured'],...(vendor.remarks?[['Notes / Remarks',vendor.remarks] as [string,string]]:[]),['Created by / Date',auditText(vendor.createdBy,vendor.createdAt)],['Last updated by / Date',auditText(vendor.updatedBy,vendor.updatedAt)]]}/>
  <Space wrap><Button disabled={!hasPos} onClick={()=>go({view:'report-vendor-details',vendor:vendor.name})}>View Vendor Purchase Report</Button><Button disabled={!hasPos} onClick={()=>go({view:'purchase-orders',vendor:vendor.name})}>View Purchase Orders</Button></Space>
  <p className="cs-caption">Use the existing reports and PO screens filtered to this vendor. Do not create duplicate purchasing records here.</p>
  {open&&<VendorStatusDialog vendor={vendor} store={store} deps={deps} onClose={()=>setOpen(false)}/>}
 </div>
}
