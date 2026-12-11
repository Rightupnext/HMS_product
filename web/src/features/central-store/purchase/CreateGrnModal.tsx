import {useState} from 'react';
import {Button,Modal} from 'antd';
import {FileTextOutlined,PlusOutlined} from '@ant-design/icons';
import type {StoreNav} from '../CentralStoreWorkspace';

// "Create GRN" first asks which receipt type to record (Against PO or Direct GRN).
export default function CreateGrnButton({go}:{go:StoreNav}){
 const [open,setOpen]=useState(false);
 const choose=(view:'grn-create'|'grn-direct')=>{setOpen(false);go({view})};
 return <>
  <Button type="primary" icon={<PlusOutlined aria-hidden="true"/>} onClick={()=>setOpen(true)}>Create GRN</Button>
  <Modal open={open} onCancel={()=>setOpen(false)} footer={null} width={520} title="Create GRN" className="cs-create-grn">
   <p className="cs-caption">Select the type of goods receipt you want to create.</p>
   <section className="cs-choice"><h3><FileTextOutlined aria-hidden="true"/> GRN Against PO</h3><p>Receive goods against an approved Purchase Order. Vendor details, ordered items and outstanding quantities will be fetched automatically.</p><Button block onClick={()=>choose('grn-create')}>Select GRN Against PO</Button></section>
   <section className="cs-choice"><h3><FileTextOutlined aria-hidden="true"/> Direct GRN</h3><p>Record goods without a linked Purchase Order. Select items manually from Item Master and enter the received quantities.</p><p className="cs-caption">Available only for authorized exceptions.</p><Button block onClick={()=>choose('grn-direct')}>Select Direct GRN</Button></section>
   <p className="cs-caption">Both receipt types follow the same verification and posting process.</p>
  </Modal>
 </>;
}
