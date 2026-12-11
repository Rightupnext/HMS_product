import {TopbarGreeting} from '../../shared/ui/ShellChrome';
import {Modal,InputNumber,Space} from 'antd';
import {http} from './billingApi';
import {serverMode} from '../../shared/api/dataSource';
import MetricCard from '../../shared/ui/MetricCard';
import {requestInvoicePrint,invoiceAmountWords} from '../../shared/ui/InvoicePrint';
import React, {useEffect, useMemo, useState} from 'react'
import {Activity, ChevronLeft, ChevronRight, FileCheck2, FileText, LayoutDashboard, Plus, Search, X} from '../../shared/ui/icons'
import {BillRecord, BillingLookups, RefundRecord, money} from './billingRecords'
import {Alert, Avatar, Button as AntButton, Checkbox, DatePicker, Dropdown, Input as AntInput, Menu as AntMenu, Select as AntSelect} from 'antd'
import {BankOutlined, BellOutlined, CalendarOutlined, ContainerOutlined, CreditCardOutlined, DashboardOutlined, FileAddOutlined, FileDoneOutlined, FileSearchOutlined, LogoutOutlined, PlusOutlined, ProfileOutlined, RollbackOutlined, SearchOutlined, SettingOutlined, TransactionOutlined, UserOutlined} from '@ant-design/icons'
import LiveClock from '../../shared/ui/LiveClock'
import {api} from './billingApi'
import './billing-workstation.css'

type Route = 'dashboard'|'bills'|'create'|'refunds'|'new-refund'|'refund-review'|'refund-receipt'|'credit'|'credit-details'|'payment-receipt'|'outstanding-statement'|'new-credit'|'credit-bill-details'|'settlement-receipt'|'payment-history'|'report'|'day-end'
type RefundDialog = 'approve'|'reject'|null
type ReportDialog = 'generate'|'close-day'|null
type Item = {name:string;qty:number;rate:number;discount:number;earningDoctor?:string;earningDoctorAmount?:number}
type CreditTab = 'overview'|'outstanding'|'credit-bills'

export type CreditAccount = {
  id: string
  patient: string
  patientId: string
  type: string
  net: number
  paid: number
  due: string
  status: string
}

export type CreditBillItem = {
  creditId: string
  billId: string
  patient: string
  patientId: string
  type: string
  approved: number
  settled: number
  status: string
  dueDate?: string
  requestDate?: string
  category?: string
  terms?: string
  payer?: string
  payerDetails?: string
  opIpNumber?: string
  reason?: string
  justification?: string
}

export type NewBillInput = {
  billingType:string;
  billDate:string;
  patientType:string;
  patientId:string;
  patient:string;
  opIpNumber:string;
  doctorName:string;
  grade:string;
  referredBy:string;
  paymentCategory:string;
  insurance:boolean;
  insuranceType:string;
  notes:string;
  items:Item[];
}

export type NewCreditInput = {billId:string;opIpNumber:string;requestDate:string;category:string;amount:number;dueDate:string;terms:string;payer:string;payerDetails:string;reason:string;justification:string}

const emptyLookups:BillingLookups={patients:[],doctors:[],services:[]}
function printBill(bill:BillRecord,payment?:{number:string;method:string;reference:string;staff:string;amount:number}){
  requestInvoicePrint({kind:/lab|investigation/i.test(bill.type)?'laboratory':/consult|doctor/i.test(bill.type)?'consultation':'receipt',number:payment?.number||bill.id,date:bill.date,patient:bill.patient,patientId:bill.patientId,encounter:bill.opIpNumber,doctor:bill.doctor,staff:payment?.staff,status:bill.status,lines:(bill.items||[]).map(i=>({name:i.name,quantity:i.qty,rate:i.rate,discount:i.discount})),subtotal:bill.gross,discount:bill.discount,total:bill.net??bill.gross-bill.discount,paid:bill.paid,method:payment?.method,reference:payment?.reference,amountWords:invoiceAmountWords(payment?.amount??bill.gross-bill.discount),note:bill.notes});
}
const errorText=(e:unknown,fallback:string)=>e instanceof Error&&e.message?e.message:fallback

function numberToWords(amount: number): string {
  if (amount <= 0) return 'Zero Rupees Only';
  const a = Math.round(amount);
  const units = ['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
  const tens = ['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
  function convert(n: number): string {
    if (n < 20) return units[n];
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + units[n % 10] : '');
    if (n < 1000) return units[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' and ' + convert(n % 100) : '');
    if (n < 100000) return convert(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 ? ' ' + convert(n % 1000) : '');
    if (n < 10000000) return convert(Math.floor(n / 100000)) + ' Lakh' + (n % 100000 ? ' ' + convert(n % 100000) : '');
    return convert(Math.floor(n / 10000000)) + ' Crore' + (n % 10000000 ? ' ' + convert(n % 10000000) : '');
  }
  return convert(a) + ' Rupees Only';
}

const billingMenu = [
  {key:'dashboard',label:'Dashboard',icon:<DashboardOutlined/>},
  {key:'bill-group',label:'Bill Management',icon:<CreditCardOutlined/>,children:[{key:'bills',label:'Bill List',icon:<ContainerOutlined/>},{key:'create',label:'Create Bill',icon:<FileAddOutlined/>}]},
  {key:'refund-group',label:'Refund Management',icon:<RollbackOutlined/>,children:[{key:'refunds',label:'Refund Requests',icon:<FileSearchOutlined/>},{key:'new-refund',label:'New Refund',icon:<PlusOutlined/>}]},
  {key:'credit',label:'Credit & Outstanding',icon:<BankOutlined/>},
  {key:'report-group',label:'Collection Reports',icon:<TransactionOutlined/>,children:[{key:'report',label:'Collection Report',icon:<ProfileOutlined/>},{key:'day-end',label:'Day-End Collection',icon:<FileDoneOutlined/>}]},
]

function Field({label,required,children,className=''}:{label:string;required?:boolean;children:React.ReactNode;className?:string}){
  let control=children;
  if(React.isValidElement(children)){
    const element=children as React.ReactElement<any>;
    if(element.type==='input')control=<AntInput {...element.props}/>;
    if(element.type==='textarea')control=<AntInput.TextArea {...element.props}/>;
    if(element.type==='select'){
      const options=React.Children.toArray(element.props.children).filter(React.isValidElement).map((option:any)=>({value:String(option.props.value??option.props.children),label:option.props.children,disabled:option.props.disabled}));
      const {children:_children,onChange,...props}=element.props;
      control=<AntSelect showSearch optionFilterProp="label" {...props} options={options} onChange={(value)=>onChange?.({target:{value}})}/>;
    }
  }
  return <label className={'bw-field '+className}><span>{label}{required&&<b> *</b>}</span>{control}</label>
}

function Choice({value,placeholder,options,allowClear,onChange}:{value:string;placeholder:string;options:string[];allowClear?:boolean;onChange:(value:string)=>void}){
  return <AntSelect showSearch optionFilterProp="label" value={value||undefined} placeholder={placeholder} allowClear={allowClear} options={options.map(o=>({value:o,label:o}))} onChange={v=>onChange(v??'')}/>
}

function Section({title,children}:{title:string;children:React.ReactNode}){
  return <section className="bw-form-section"><h3>{title}</h3>{children}</section>
}

function Status({value}:{value:string}){
  return <span className={'bw-status '+value.toLowerCase().replaceAll(' ','-')}>{value}</span>
}

export default function BillingWorkstation({onExit,onLogout,userName='Billing Staff'}:{onExit?:()=>void;onLogout?:()=>Promise<void>;userName?:string}){
  const [route,setRoute]=useState<Route>('dashboard')
  const [openMenu,setOpenMenu]=useState<string[]>(['bill-group'])
  const [billEdit,setBillEdit]=useState<(BillRecord&{updatedAt:string})|null>(null);const [billItems,setBillItems]=useState<Item[]>([]);const [billNotes,setBillNotes]=useState('');
  const [bills,setBills]=useState<BillRecord[]>([])
  const [refunds,setRefunds]=useState<RefundRecord[]>([])
  const [credits,setCredits]=useState<CreditAccount[]>([])
  const [creditBills,setCreditBills]=useState<CreditBillItem[]>([])
  const [lookups,setLookups]=useState<BillingLookups>(emptyLookups)
  const [loading,setLoading]=useState(true)
  const [loadError,setLoadError]=useState('')
  const [saving,setSaving]=useState(false)
  const [query,setQuery]=useState('')
  const [status,setStatus]=useState('All')
  const [type,setType]=useState('All')
  const [billDateFilter,setBillDateFilter]=useState('')

  const [paymentBill,setPaymentBill]=useState<BillRecord|null>(null)
  const [lastPaidBill,setLastPaidBill]=useState<BillRecord|null>(null)
  const [lastReceiptNumber,setLastReceiptNumber]=useState('')
  const [lastPayment,setLastPayment]=useState(0)
  const [lastPaymentMode,setLastPaymentMode]=useState('Cash')
  const [lastPaymentRef,setLastPaymentRef]=useState('')

  const [creditTab,setCreditTab]=useState<CreditTab>('overview')
  const [selectedCredit,setSelectedCredit]=useState<CreditAccount|null>(null)
  const [selectedCreditBill,setSelectedCreditBill]=useState<CreditBillItem|null>(null)
  const [settlementOpen,setSettlementOpen]=useState(false)
  const [lastSettlement,setLastSettlement]=useState<{record:CreditBillItem;receiptNo:string;amount:number;mode:string;reference:string}|null>(null)

  const [selectedRefund,setSelectedRefund]=useState<RefundRecord|null>(null)
  const [refundDialog,setRefundDialog]=useState<RefundDialog>(null)
  const [refundProcessOpen,setRefundProcessOpen]=useState(false)
  const [reviewRemarks,setReviewRemarks]=useState('')
  const [rejectionReason,setRejectionReason]=useState('')
  const [reportDialog,setReportDialog]=useState<ReportDialog>(null)
  const [dayEndVersion,setDayEndVersion]=useState(0)
  const [toast,setToast]=useState('')

  useEffect(()=>{if(!loading&&!loadError)localStorage.setItem('prems.v2.billing-clearance',JSON.stringify({bills,credits:creditBills,refunds}))},[bills,creditBills,refunds,loading,loadError]);
  async function loadAll(){
    setLoading(true);setLoadError('');
    try{
      const [b,r,c,cb,l]=await Promise.all([
        api.get<BillRecord[]>('/billing/bills'),
        api.get<RefundRecord[]>('/billing/refunds'),
        api.get<CreditAccount[]>('/billing/credit-accounts'),
        api.get<CreditBillItem[]>('/billing/credit-bills'),
        api.get<BillingLookups>('/billing/lookups'),
      ]);
      setBills(b);setRefunds(r);setCredits(c);setCreditBills(cb);setLookups(l);
    }catch(e){
      setLoadError(errorText(e,'Billing records could not be loaded.'));
    }finally{
      setLoading(false);
    }
  }

  async function refreshCredits(){
    try{
      const [c,cb]=await Promise.all([api.get<CreditAccount[]>('/billing/credit-accounts'),api.get<CreditBillItem[]>('/billing/credit-bills')]);
      setCredits(c);setCreditBills(cb);
    }catch{/* list refresh is best-effort; the saved record is already shown */}
  }

  useEffect(()=>{void loadAll()},[])

  const shownBills=useMemo(()=>{
    return bills.filter(b=>{
      const matchQuery=(b.id+' '+b.patient+' '+b.patientId).toLowerCase().includes(query.toLowerCase());
      const matchStatus=status==='All'||b.status===status;
      const matchType=type==='All'||b.type.toLowerCase()===type.toLowerCase();
      const matchDate=!billDateFilter||b.date.toLowerCase().includes(billDateFilter.toLowerCase());
      return matchQuery&&matchStatus&&matchType&&matchDate;
    });
  },[bills,query,status,type,billDateFilter])

  const title=route==='dashboard'?['Billing Dashboard','Monitor billing activities, payments, outstanding balances and daily collections.']:route==='bills'?['Bill Management','Search, filter, review and manage patient bills and payment status.']:route==='create'?['Create Bill','Create and manage patient billing across hospital services.']:route==='refunds'?['Refund Management','View, review and track patient refund requests.']:route==='new-refund'?['New Refund Request','Create a refund request against an existing patient payment receipt.']:route==='refund-review'?['Refund Approval','Review refund requests, authorize eligible amounts, and process approved refunds.']:route==='refund-receipt'?['Refund Receipt Preview','Review and print the completed refund receipt.']:route==='credit'?['Credit & Outstanding Overview','Monitor outstanding balances, manage credit bills, and track settlements.']:route==='credit-details'?['Outstanding Bill Details','Review bill information, previous collections, and remaining payable amount.']:route==='payment-receipt'?['Payment Receipt Preview','Review the generated receipt after confirming a bill payment.']:route==='outstanding-statement'?['Outstanding Statement Preview','Preview, print, or export an outstanding statement.']:route==='new-credit'?['New Credit Request','Create a credit request for an existing patient bill.']:route==='credit-bill-details'?['Credit Bill Details','Review credit terms, outstanding balance, settlement history, and available actions.']:route==='settlement-receipt'?['Settlement Receipt Preview','Review and print the receipt after recording a credit settlement.']:route==='payment-history'?['Payment History','Review previous receipts and collections.']:route==='day-end'?['Day-End Collection','Review daily collections, reconcile payment modes, and close the billing day after verification.']:['Collection Reports','Monitor payment collections, analyze billing revenue, and generate daily collection reports across hospital departments.']
  const creditRoutes:Route[]=['credit-details','payment-receipt','outstanding-statement','new-credit','credit-bill-details','settlement-receipt','payment-history']
  const selectedMenu=route==='refund-review'||route==='refund-receipt'?'refunds':creditRoutes.includes(route)?'credit':route
  const accountInitials=userName.split(/\s+/).filter(Boolean).slice(0,2).map(part=>part[0]).join('').toUpperCase()

  function flash(text:string){setToast(text);window.setTimeout(()=>setToast(''),4500)}
  async function editBill(b:BillRecord){try{const d=await api.get<BillRecord&{updatedAt:string}>('/billing/bills/'+encodeURIComponent(b.id));setBillEdit(d);setBillItems((d.items??[]).map(i=>({...i,discount:i.discount??0})));setBillNotes(d.notes??'')}catch(e){flash(errorText(e,'Bill could not be opened.'))}}
  function deleteBill(b:BillRecord){let reason='';Modal.confirm({title:'Delete / cancel unpaid bill?',content:<><p>The bill number and audit history are retained.</p><AntInput.TextArea placeholder="Cancellation reason" onChange={e=>reason=e.target.value}/></>,okText:'Cancel bill',okButtonProps:{danger:true},onOk:async()=>{if(!reason.trim())throw Error('Enter a cancellation reason.');await http('/billing/bills/'+encodeURIComponent(b.id),{method:'DELETE',body:JSON.stringify({reason})});await loadAll();flash('Bill cancelled; audit retained.')}})}
  async function saveBillEdit(){if(!billEdit)return;setSaving(true);try{await api.patch('/billing/bills/'+encodeURIComponent(billEdit.id),{updatedAt:billEdit.updatedAt,items:billItems,notes:billNotes});setBillEdit(null);await loadAll();flash('Bill updated.')}catch(e){flash(errorText(e,'Bill could not be updated.'))}finally{setSaving(false)}}
  function openPayment(b:BillRecord){setPaymentBill(b)}
  function navigate(next:Route){setRoute(next);if(next==='bills'||next==='create')setOpenMenu(['bill-group']);else if(next==='refunds'||next==='new-refund'||next==='refund-review'||next==='refund-receipt')setOpenMenu(['refund-group']);else if(next==='report'||next==='day-end')setOpenMenu(['report-group']);else if(next==='credit'||creditRoutes.includes(next))setOpenMenu([])}

  async function confirmPayment(paymentData:{amount:number;mode:string;reference?:string;remarks?:string}){
    if(!paymentBill||paymentData.amount<=0||saving)return;
    setSaving(true);
    try{
      const res=await api.post<{receiptNumber:string;transactionReference:string;bill:BillRecord}>(`/billing/bills/${paymentBill.id}/payments`,paymentData);
      setBills(all=>all.map(b=>b.id===res.bill.id?res.bill:b));
      setLastPaidBill(res.bill);
      setLastReceiptNumber(res.receiptNumber);
      setLastPayment(paymentData.amount);
      setLastPaymentMode(paymentData.mode);
      setLastPaymentRef(res.transactionReference);
      setPaymentBill(null);
      void refreshCredits();
      navigate('payment-receipt');
      flash(`Payment of ${money(paymentData.amount)} received. Receipt ${res.receiptNumber} generated.`);
    }catch(e){
      flash(errorText(e,'Payment could not be saved.'));
    }finally{
      setSaving(false);
    }
  }

  function openRefundReview(refund:RefundRecord){setSelectedRefund(refund);setReviewRemarks(refund.reviewRemarks||'');setRejectionReason('');setRoute('refund-review')}

  async function updateRefund(nextStatus:'Approved'|'Rejected'){
    if(!selectedRefund||saving)return;
    setSaving(true);
    try{
      const res=await api.patch<{status:RefundRecord['status'];reviewRemarks:string;rejectionReason:string}>(`/billing/refunds/${selectedRefund.id}/status`,{
        status:nextStatus,
        remarks:reviewRemarks,
        rejectionReason:nextStatus==='Rejected'?rejectionReason:undefined,
      });
      const updated={...selectedRefund,...res};
      setRefunds(all=>all.map(refund=>refund.id===selectedRefund.id?updated:refund));
      setSelectedRefund(updated);
      setRefundDialog(null);
      setRoute('refunds');
      flash(nextStatus==='Approved'?'Refund approved successfully.':'Refund request rejected.');
    }catch(e){
      flash(errorText(e,'Refund decision could not be saved.'));
    }finally{
      setSaving(false);
    }
  }

  async function confirmRefundProcess(reference:string,mode:string){
    if(!selectedRefund||saving)return;
    setSaving(true);
    try{
      const res=await api.post<Partial<RefundRecord>>(`/billing/refunds/${selectedRefund.id}/process`,{refundMode:mode,reference});
      const updated:RefundRecord={...selectedRefund,...res,status:'Completed'};
      setRefunds(all=>all.map(refund=>refund.id===selectedRefund.id?updated:refund));
      setSelectedRefund(updated);
      setRefundProcessOpen(false);
      setDayEndVersion(v=>v+1);
      navigate('refund-receipt');
      flash('Refund processed and receipt generated.');
    }catch(e){
      flash(errorText(e,'Refund could not be processed.'));
    }finally{
      setSaving(false);
    }
  }

  async function saveCreatedBill(billInput:NewBillInput,collect=false):Promise<boolean>{
    if(saving)return false;
    setSaving(true);
    try{
      const created=await api.post<BillRecord>('/billing/bills',{
        type:billInput.billingType,
        date:billInput.billDate,
        patientType:billInput.patientType,
        patientId:billInput.patientId,
        patientName:billInput.patient,
        opIpNumber:billInput.opIpNumber,
        doctorName:billInput.doctorName,
        grade:billInput.grade,
        referredBy:billInput.referredBy,
        paymentCategory:billInput.paymentCategory,
        notes:billInput.notes,
        insurance:billInput.insurance,
        insuranceType:billInput.insurance?billInput.insuranceType:undefined,
        items:billInput.items,
      });
      setBills(all=>[created,...all]);
      void refreshCredits();
      if(collect&&created.status!=='Paid'){
        openPayment(created);
      }else{
        setRoute('bills');
      }
      flash(`Bill ${created.id} saved successfully.`);
      return true;
    }catch(e){
      flash(errorText(e,'Bill could not be saved.'));
      return false;
    }finally{
      setSaving(false);
    }
  }

  async function submitNewRefund(input:{
    billId:string;
    receiptNo?:string;
    patient:string;
    originalPaymentMode:string;
    amount:number;
    reason:string;
    submitTo:string;
    remarks:string;
  }){
    if(saving)return;
    setSaving(true);
    try{
      const created=await api.post<RefundRecord>('/billing/refunds',input);
      setRefunds(all=>[{...created,originalPaymentMode:input.originalPaymentMode,submitTo:input.submitTo,remarks:input.remarks},...all]);
      setRoute('refunds');
      flash(`Refund request ${created.id} submitted for approval.`);
    }catch(e){
      flash(errorText(e,'Refund request could not be saved.'));
    }finally{
      setSaving(false);
    }
  }

  async function submitNewCredit(creditData:NewCreditInput){
    if(saving)return;
    setSaving(true);
    try{
      const created=await api.post<CreditBillItem>('/billing/credit-bills',creditData);
      setCreditBills(all=>[created,...all]);
      setCreditTab('credit-bills');
      navigate('credit');
      flash(`Credit request ${created.creditId} saved.`);
    }catch(e){
      flash(errorText(e,'Credit request could not be saved.'));
    }finally{
      setSaving(false);
    }
  }

  async function confirmCreditSettlement(settleData:{amount:number;mode:string;reference:string;remarks:string}){
    if(!selectedCreditBill||settleData.amount<=0||saving)return;
    setSaving(true);
    try{
      const res=await api.post<{receiptNumber:string;reference:string;credit:CreditBillItem;bill:BillRecord}>(`/billing/credit-bills/${selectedCreditBill.creditId}/settle`,settleData);
      setCreditBills(all=>all.map(c=>c.creditId===res.credit.creditId?res.credit:c));
      setBills(all=>all.map(b=>b.id===res.bill.id?res.bill:b));
      void refreshCredits();
      setSelectedCreditBill(res.credit);
      setLastSettlement({record:res.credit,receiptNo:res.receiptNumber,amount:settleData.amount,mode:settleData.mode,reference:res.reference});
      setSettlementOpen(false);
      navigate('settlement-receipt');
      flash('Settlement recorded and receipt generated.');
    }catch(e){
      flash(errorText(e,'Settlement could not be saved.'));
    }finally{
      setSaving(false);
    }
  }

  async function handleCloseDay(remarks:string){
    if(saving)return;
    setSaving(true);
    try{
      await api.post('/billing/reports/day-end/close',{remarks});
      setDayEndVersion(v=>v+1);
      flash('Billing day closed successfully.');
      setReportDialog(null);
    }catch(e){
      flash(errorText(e,'Day-end closure could not be saved.'));
    }finally{
      setSaving(false);
    }
  }

  function viewCreditBill(record:CreditBillItem){
    setSelectedCreditBill(record);
    setSelectedCredit(credits.find(item=>item.id===record.billId)??null);
    navigate('credit-bill-details');
  }

  function collectOutstanding(account:CreditAccount){
    const bill=bills.find(x=>x.id===account.id);
    if(bill)openPayment(bill);
    else flash(`Bill ${account.id} was not found. Reload the bill list and try again.`);
  }

  return <div className="billing-workstation">
    <aside className="bw-sidebar">
      <div className="bw-brand"><span className="hms-brand" aria-label="HMS"><span className="hms-brand-mark">+</span><span className="hms-brand-text">HMS<small>Hospital Management</small></span></span></div>
      <div className="bw-workspace-label">BILLING WORKSPACE</div>
      <nav><AntMenu className="bw-nav-menu" mode="inline" items={billingMenu} selectedKeys={[selectedMenu]} openKeys={openMenu} onOpenChange={keys=>setOpenMenu(keys.slice(-1) as string[])} onClick={({key})=>navigate(key as Route)}/></nav>
      
      <div className="bw-user">
        <Avatar className="bw-user-avatar">{accountInitials}</Avatar>
        <div><strong>{userName}</strong><small>Billing &amp; Accounts</small></div>
      </div>
    </aside>

    <div className="bw-shell">
      <header className="bw-topbar">
        <TopbarGreeting title="Billing"/>
        <div className="bw-top-actions">
          <LiveClock/>
          <AntButton className="bw-notification" type="text" icon={<BellOutlined/>} aria-label="Notifications"><i>{refunds.filter(r=>r.status==='Pending Approval').length}</i></AntButton>
          <Dropdown trigger={['click']} menu={{items:[{key:'dashboard',label:'Billing Dashboard',icon:<DashboardOutlined/>},{key:'report',label:'Collection Reports',icon:<ProfileOutlined/>},{type:'divider' as const},{key:'logout',label:'Logout',icon:<LogoutOutlined/>}],onClick:({key})=>key==='logout'?void onLogout?.():navigate(key as Route)}}>
            <AntButton className="bw-account"><Avatar>{accountInitials}</Avatar><span>{userName}</span></AntButton>
          </Dropdown>
        </div>
      </header>

      <main>
        <div className="bw-page-head">
          <div><span className="bw-eyebrow">BILLING WORKSPACE</span><h1>{title[0]}</h1><p>{title[1]}</p></div>
          {route==='dashboard'&&<div className="bw-head-actions"><AntButton type="primary" icon={<PlusOutlined/>} onClick={()=>navigate('create')}>Create Bill</AntButton></div>}
          {route==='bills'&&<AntButton type="primary" icon={<PlusOutlined/>} onClick={()=>navigate('create')}>Create Bill</AntButton>}
          {route==='refunds'&&<AntButton type="primary" icon={<PlusOutlined/>} onClick={()=>navigate('new-refund')}>New Refund</AntButton>}
          {route==='report'&&<div className="bw-head-actions"><AntButton icon={<CalendarOutlined/>} onClick={()=>navigate('day-end')}>Day-end Report</AntButton><AntButton type="primary" icon={<FileDoneOutlined/>} onClick={()=>setReportDialog('generate')}>Generate Report</AntButton></div>}
          {route==='day-end'&&<AntButton icon={<RollbackOutlined/>} onClick={()=>navigate('report')}>Back to reports</AntButton>}
          {(route==='create'||route==='new-refund')&&<Status value="Draft"/>}
        </div>

        {loadError&&<Alert type="error" showIcon style={{marginBottom:16}} message="Billing server unavailable" description={loadError} action={<AntButton onClick={()=>void loadAll()}>Retry</AntButton>}/>}
        {loading&&!loadError&&<Alert type="info" showIcon style={{marginBottom:16}} message="Loading billing records…"/>}

        <Modal open={!!billEdit} width={850} title={`Edit unpaid bill · ${billEdit?.id??''}`} onCancel={()=>setBillEdit(null)} onOk={saveBillEdit} confirmLoading={saving} okText="Save bill changes">{billItems.map((i,n)=><div key={n} className="bw-bill-edit-row"><AntInput aria-label="Bill item name" value={i.name} onChange={e=>setBillItems(a=>a.map((v,k)=>k===n?{...v,name:e.target.value}:v))}/>{(['qty','rate','discount'] as const).map(k=><InputNumber key={k} aria-label={k} min={k==='qty'?1:0} value={i[k]} onChange={v=>setBillItems(a=>a.map((it,j)=>j===n?{...it,[k]:v??0}:it))}/>)}<AntButton danger onClick={()=>setBillItems(a=>a.filter((_,j)=>j!==n))}>Remove</AntButton></div>)}<Space wrap><AntButton onClick={()=>setBillItems(a=>[...a,{name:'',qty:1,rate:0,discount:0}])}>Add item</AntButton><strong>{money(billItems.reduce((n,i)=>n+i.qty*i.rate-i.discount,0))}</strong></Space><AntInput.TextArea aria-label="Bill notes" value={billNotes} onChange={e=>setBillNotes(e.target.value)} style={{marginTop:12}}/></Modal>
        {route==='dashboard'&&<BillingDashboard bills={bills} refunds={refunds} onNavigate={navigate}/>}
        {!serverMode&&<Alert type="info" showIcon title="Standalone billing preview" description="Records and payments are saved in this browser only. This is not a live hospital payment."/>}
        {route==='bills'&&<BillsPage rows={shownBills} totalCount={bills.length} query={query} setQuery={setQuery} status={status} setStatus={setStatus} type={type} setType={setType} dateFilter={billDateFilter} setDateFilter={setBillDateFilter} onPay={openPayment} onEdit={editBill} onDelete={deleteBill}/>}
        {route==='create'&&<CreateBill lookups={lookups} saving={saving} onBack={()=>navigate('bills')} onSave={saveCreatedBill}/>}
        {route==='refunds'&&<RefundsPage rows={refunds} onReview={openRefundReview} onProcess={refund=>{setSelectedRefund(refund);setRefundProcessOpen(true)}}/>}
        {route==='new-refund'&&<NewRefund bills={bills} refunds={refunds} saving={saving} onCancel={()=>navigate('refunds')} onSubmit={submitNewRefund}/>}
        {route==='refund-review'&&selectedRefund&&<RefundReview refund={selectedRefund} remarks={reviewRemarks} setRemarks={setReviewRemarks} onBack={()=>navigate('refunds')} onReject={()=>setRefundDialog('reject')} onApprove={()=>setRefundDialog('approve')}/>}
        {route==='refund-receipt'&&selectedRefund&&<RefundReceipt refund={selectedRefund} onBack={()=>navigate('refunds')}/>}
        {route==='credit'&&<CreditOverview tab={creditTab} setTab={setCreditTab} accounts={credits} creditBills={creditBills} onView={account=>{setSelectedCredit(account);navigate('credit-details')}} onViewCredit={viewCreditBill} onRequestCredit={()=>navigate('new-credit')}/>}
        {route==='credit-details'&&selectedCredit&&<OutstandingDetails account={selectedCredit} onBack={()=>navigate('credit')} onPay={()=>collectOutstanding(selectedCredit)} onStatement={()=>navigate('outstanding-statement')}/>}
        {route==='payment-receipt'&&lastPaidBill&&<PaymentReceipt bill={lastPaidBill} receiptNumber={lastReceiptNumber} amount={lastPayment} mode={lastPaymentMode} reference={lastPaymentRef} userName={userName} onBack={()=>navigate('bills')}/>}
        {route==='outstanding-statement'&&selectedCredit&&<OutstandingStatement account={selectedCredit} onBack={()=>navigate(selectedCreditBill?.billId===selectedCredit.id?'credit-bill-details':'credit-details')}/>}
        {route==='new-credit'&&<NewCreditRequest bills={bills} saving={saving} onCancel={()=>navigate('credit')} onSubmit={submitNewCredit}/>}
        {route==='credit-bill-details'&&selectedCreditBill&&<CreditBillDetails record={selectedCreditBill} onBack={()=>navigate('credit')} onStatement={selectedCredit?()=>navigate('outstanding-statement'):undefined} onHistory={()=>navigate('payment-history')} onSettle={()=>setSettlementOpen(true)}/>}
        {route==='settlement-receipt'&&lastSettlement&&<SettlementReceipt record={lastSettlement.record} receiptNo={lastSettlement.receiptNo} amount={lastSettlement.amount} mode={lastSettlement.mode} reference={lastSettlement.reference} userName={userName} onBack={()=>navigate('credit-bill-details')}/>}
        {route==='payment-history'&&selectedCreditBill&&<PaymentHistory record={selectedCreditBill} onBack={()=>navigate('credit-bill-details')}/>}
        {route==='report'&&<ReportPage version={bills.length+dayEndVersion}/>}
        {route==='day-end'&&<DayEndPage version={dayEndVersion} onCloseDay={()=>setReportDialog('close-day')}/>}
      </main>
    </div>

    {paymentBill&&<PaymentModal bill={paymentBill} saving={saving} onClose={()=>setPaymentBill(null)} onConfirm={confirmPayment}/>}
    {selectedRefund&&refundDialog&&<RefundDecisionModal kind={refundDialog} refund={selectedRefund} reason={rejectionReason} setReason={setRejectionReason} onClose={()=>setRefundDialog(null)} onConfirm={()=>updateRefund(refundDialog==='approve'?'Approved':'Rejected')}/>}
    {selectedRefund&&refundProcessOpen&&<ProcessRefundModal refund={selectedRefund} onClose={()=>setRefundProcessOpen(false)} onConfirm={confirmRefundProcess}/>}
    {settlementOpen&&selectedCreditBill&&<SettlementModal record={selectedCreditBill} onClose={()=>setSettlementOpen(false)} onConfirm={confirmCreditSettlement}/>}
    {reportDialog&&<ReportActionModal kind={reportDialog} onClose={()=>setReportDialog(null)} onConfirm={remarks=>{if(reportDialog==='close-day'){void handleCloseDay(remarks)}else{window.print();setReportDialog(null)}}}/>}
    {toast&&<div className="bw-toast">{toast}</div>}
  </div>
}

/* ─────────────────────────────────────────────────────────────────────────────
   1. DASHBOARD
───────────────────────────────────────────────────────────────────────────── */
function BillingDashboard({bills,refunds,onNavigate}:{bills:BillRecord[];refunds:RefundRecord[];onNavigate:(route:Route)=>void}){
  const totalPaid=bills.reduce((s,b)=>s+(b.paid||0),0);
  const billsCount=bills.length;
  const pendingCount=bills.filter(b=>b.status==='Pending'||b.status==='Partial').length;
  const outstanding=bills.filter(b=>b.status!=='Cancelled').reduce((s,b)=>s+Math.max(0,(b.gross-b.discount)-(b.paid||0)),0);
  const advanceCollected=bills.filter(b=>b.status==='Paid').reduce((s,b)=>s+(b.paid||0),0);
  const pendingRefunds=refunds.filter(r=>r.status==='Pending Approval').length;

  const typeMap=new Map<string,number>();
  for(const b of bills){
    const t=b.type||'General';
    typeMap.set(t,(typeMap.get(t)||0)+(b.paid||0));
  }
  if(typeMap.size===0){
    typeMap.set('Consultation',0);
    typeMap.set('Laboratory',0);
    typeMap.set('Pharmacy',0);
  }
  const types=Array.from(typeMap.entries()).map(([k,v])=>[k,v] as const);
  const max=Math.max(1,...types.map(t=>t[1]));

  return <div className="bw-dashboard">
    <div className="bw-dashboard-metrics six">
      <MetricCard onClick={()=>onNavigate('report')} label="Today's Collection" value={money(totalPaid)} description="Total received"/>
      <MetricCard onClick={()=>onNavigate('bills')} label="Bills Generated" value={billsCount} description="Across hospital services"/>
      <MetricCard onClick={()=>onNavigate('credit')} label="Pending Payments" value={pendingCount} description="Bills awaiting settlement"/>
      <MetricCard onClick={()=>onNavigate('credit')} label="Outstanding Amount" value={money(outstanding)} description="Unpaid bill balance"/>
      <MetricCard onClick={()=>onNavigate('payment-history')} label="Completed Payments" value={money(advanceCollected)} description="Fully paid bills"/>
      <MetricCard onClick={()=>onNavigate('refunds')} label="Pending Refunds" value={String(pendingRefunds).padStart(2,'0')} description="Awaiting authorization"/>
    </div>
    <section className="bw-dashboard-card bw-type-chart">
      <div className="bw-card-title"><div><h2>Collection by Billing Type</h2><p>Collections calculated from current hospital bill records</p></div></div>
      <div className="bw-dashboard-chart">
        {types.map(type=><div className="bw-dashboard-column" key={type[0]}>
          <span>{money(type[1])}</span>
          <i style={{height:`${Math.max(16,Math.round(type[1]/max*140))}px`}}/>
          <b>{type[0]}</b>
        </div>)}
      </div>
    </section>
    <div className="bw-dashboard-grid">
      <section className="bw-dashboard-card">
        <div className="bw-card-title bw-card-title-row"><div><h2>Recent Bills</h2></div><AntButton type="link" size="small" onClick={()=>onNavigate('bills')}>View All</AntButton></div>
        <div className="bw-table-scroll">
          <table>
            <thead><tr><th>Bill No.</th><th>Patient</th><th>Type</th><th>Net Amount</th><th>Status</th></tr></thead>
            <tbody>
              {bills.slice(0,5).map(bill=><tr key={bill.id}><td>{bill.id}</td><td>{bill.patient}</td><td>{bill.type}</td><td>{money(bill.gross-bill.discount)}</td><td><Status value={bill.status}/></td></tr>)}
            </tbody>
          </table>
        </div>
      </section>
      <section className="bw-dashboard-card">
        <div className="bw-card-title"><div><h2>Pending Actions</h2></div></div>
        <button className="bw-action-row" onClick={()=>onNavigate('bills')}><span>Bills awaiting payment</span><strong>{pendingCount}</strong></button>
        <button className="bw-action-row" onClick={()=>onNavigate('refunds')}><span>Refund requests awaiting review</span><strong>{pendingRefunds}</strong></button>
        <button className="bw-action-row" onClick={()=>onNavigate('credit')}><span>Bills with outstanding balances</span><strong>{pendingCount}</strong></button>
      </section>
    </div>
  </div>
}

/* ─────────────────────────────────────────────────────────────────────────────
   2. BILLS LIST
───────────────────────────────────────────────────────────────────────────── */
function BillsPage({rows,totalCount,query,setQuery,status,setStatus,type,setType,dateFilter,setDateFilter,onPay,onEdit,onDelete}:{rows:BillRecord[];onEdit:(b:BillRecord)=>void;onDelete:(b:BillRecord)=>void;totalCount:number;query:string;setQuery:(v:string)=>void;status:string;setStatus:(v:string)=>void;type:string;setType:(v:string)=>void;dateFilter:string;setDateFilter:(v:string)=>void;onPay:(b:BillRecord)=>void}){
  return <>
    <div className="bw-filters">
      <AntInput prefix={<SearchOutlined/>} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search Bill No. / Patient ID / Patient Name"/>
      <AntInput value={dateFilter} onChange={e=>setDateFilter(e.target.value)} placeholder="Filter by date (e.g. 26-Oct-2026)"/>
      <AntSelect showSearch optionFilterProp="label" value={type} onChange={setType} aria-label="Billing type" options={['All','INVESTIGATION','CONSULTATION','PHARMACY','SERVICE','PROCEDURE','LABORATORY','SURGERY'].map(value=>({value,label:value}))}/>
      <AntSelect showSearch optionFilterProp="label" value={status} onChange={setStatus} aria-label="Status" options={['All','Pending','Partial','Paid','Cancelled'].map(value=>({value,label:value}))}/>
    </div>
    <div className="bw-table-card">
      <div className="bw-table-scroll">
        <table>
          <thead><tr><th>Bill No.</th><th>Date</th><th>Type</th><th>Patient ID</th><th>Patient</th><th>Doctor</th><th>Insurance</th><th>Insurance Type</th><th>Gross</th><th>Discount</th><th>Net</th><th>Paid</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {rows.map(b=><tr key={b.id}><td>{b.id}</td><td>{b.date}</td><td>{b.type}</td><td>{b.patientId}</td><td>{b.patient}</td><td>{b.doctor}</td><td>{b.insurance?'Yes':'No'}</td><td>{b.insuranceType}</td><td>{money(b.gross)}</td><td>{money(b.discount)}</td><td>{money(b.gross-b.discount)}</td><td>{money(b.paid)}</td><td><Status value={b.status}/></td><td><AntButton type="link" size="small" disabled={b.status==='Cancelled'} onClick={()=>onPay(b)}>{b.status==='Paid'?'View':'Collect'}</AntButton><AntButton type="link" size="small" onClick={()=>printBill(b)}>Print</AntButton>{b.paid===0&&b.status!=='Cancelled'&&<><AntButton type="link" size="small" onClick={()=>onEdit(b)}>Edit</AntButton><AntButton type="link" size="small" danger onClick={()=>onDelete(b)}>Delete</AntButton></>}</td></tr>)}
          </tbody>
        </table>
      </div>
      <div className="bw-pagination">
        <span>Showing 1–{rows.length} of {totalCount} bills</span>
      </div>
    </div>
  </>
}

/* ─────────────────────────────────────────────────────────────────────────────
   3. CREATE BILL (Fully Controlled Inputs)
───────────────────────────────────────────────────────────────────────────── */
function CreateBill({lookups,saving,onBack,onSave}:{
  lookups:BillingLookups;
  saving:boolean;
  onBack:()=>void;
  onSave:(billData:NewBillInput,collect:boolean)=>Promise<boolean>;
}){
  const today=()=>new Date().toISOString().slice(0,10)
  const [billingType,setBillingType]=useState('')
  const [billDate,setBillDate]=useState(today)
  const [patientType,setPatientType]=useState('')
  const [patientId,setPatientId]=useState('')
  const [patient,setPatient]=useState('')
  const [opIpNumber,setOpIpNumber]=useState('')
  const [doctorName,setDoctorName]=useState('')
  const [grade,setGrade]=useState('')
  const [referredBy,setReferredBy]=useState('')
  const [paymentCategory,setPaymentCategory]=useState('')
  const [insurance,setInsurance]=useState(false)
  const [insuranceType,setInsuranceType]=useState('')
  const [notes,setNotes]=useState('')

  const [items,setItems]=useState<Item[]>([])
  const [draftName,setDraftName]=useState('')
  const [draftQty,setDraftQty]=useState<number|''>(1)
  const [draftRate,setDraftRate]=useState<number|''>('')
  const [draftDiscount,setDraftDiscount]=useState<number|''>('')
  const [draftDoctor,setDraftDoctor]=useState('')
  const [draftDoctorAmount,setDraftDoctorAmount]=useState<number|''>('')
  const [showErrors,setShowErrors]=useState(false)

  function handlePatientSelect(id:string){
    setPatientId(id);
    const p=lookups.patients.find(x=>x.id.toLowerCase()===id.trim().toLowerCase());
    if(p){
      setPatientId(p.id);
      setPatient(p.name);
      setPatientType(p.type);
      setOpIpNumber(p.opIpNumber);
      if(p.doctor)setDoctorName(p.doctor);
      if(p.grade)setGrade(p.grade.charAt(0)+p.grade.slice(1).toLowerCase());
      if(p.referredBy)setReferredBy(p.referredBy);
      if(p.insurance){setInsurance(true);setInsuranceType(p.insurance);setPaymentCategory('Insurance')}
    }
  }

  function handleServiceSelect(name:string){
    setDraftName(name);
    const service=lookups.services.find(s=>s.name===name);
    if(service)setDraftRate(service.rate);
  }

  const qty=Number(draftQty)||0
  const rate=Number(draftRate)||0
  const itemDiscount=Number(draftDiscount)||0
  const draftError=!draftName.trim()?'Enter the item / service name.':qty<=0?'Quantity must be at least 1.':draftRate===''?'Enter the unit rate.':itemDiscount>qty*rate?'Discount cannot exceed the item amount.':''

  function clearDraft(){
    setDraftName('');
    setDraftQty(1);
    setDraftRate('');
    setDraftDiscount('');
    setDraftDoctor('');
    setDraftDoctorAmount('');
  }

  function addItem(){
    if(draftError)return;
    setItems(all=>[...all,{
      name:draftName.trim(),
      qty,
      rate,
      discount:itemDiscount,
      earningDoctor:draftDoctor.trim()||undefined,
      earningDoctorAmount:typeof draftDoctorAmount==='number'?draftDoctorAmount:undefined
    }]);
    clearDraft();
  }

  const grossTotal=items.reduce((s,i)=>s+i.qty*i.rate,0);
  const totalDiscount=items.reduce((s,i)=>s+i.discount,0);
  const netPayable=Math.max(0,grossTotal-totalDiscount);

  const missing=[
    !billingType&&'Billing Type',
    !billDate&&'Bill Date',
    !patientType&&'Patient Type',
    !patientId.trim()&&'Patient ID',
    !patient.trim()&&'Patient Name',
    insurance&&!insuranceType&&'Insurance Type',
    items.length===0&&'at least one bill item',
  ].filter(Boolean) as string[]

  async function submit(collect:boolean){
    if(missing.length){setShowErrors(true);return}
    const saved=await onSave({
      billingType,
      billDate,
      patientType,
      patientId:patientId.trim(),
      patient:patient.trim(),
      opIpNumber:opIpNumber.trim(),
      doctorName:doctorName.trim(),
      grade,
      referredBy:referredBy.trim(),
      paymentCategory,
      insurance,
      insuranceType:insurance?insuranceType:'',
      notes:notes.trim(),
      items,
    },collect);
    if(saved)setShowErrors(false);
  }

  return <div className="bw-form-page">
    <Section title="Billing Type">
      <Field label="Billing Type" required>
        <Choice value={billingType} placeholder="Select billing type" options={['Laboratory','Consultation','Pharmacy','Procedure','Service','Inpatient','Surgery']} onChange={setBillingType}/>
      </Field>
    </Section>

    <Section title="Bill & Patient Information">
      <div className="bw-form-grid five">
        <Field label="Bill Date" required>
          <input type="date" value={billDate} onChange={e=>setBillDate(e.target.value)}/>
        </Field>
        <Field label="Patient Type" required>
          <Choice value={patientType} placeholder="Select patient type" options={['Outpatient','Inpatient']} onChange={setPatientType}/>
        </Field>
        <Field label="Patient ID" required>
          <input value={patientId} onChange={e=>handlePatientSelect(e.target.value)} placeholder="Search registered patient ID" list="patient-list"/>
        </Field>
        <datalist id="patient-list">
          {lookups.patients.map(p=><option key={p.id} value={p.id}>{p.name} ({p.type})</option>)}
        </datalist>
        <Field label="OP / IP Number">
          <input value={opIpNumber} onChange={e=>setOpIpNumber(e.target.value)} placeholder="Visit / admission no."/>
        </Field>
        <Field label="Patient Name" required>
          <input value={patient} onChange={e=>setPatient(e.target.value)} placeholder="Enter full name"/>
        </Field>
        <Field label="Doctor Name">
          <input value={doctorName} onChange={e=>setDoctorName(e.target.value)} placeholder="Doctor name" list="doctor-list"/>
        </Field>
        <datalist id="doctor-list">
          {lookups.doctors.map(name=><option key={name} value={name}/>)}
        </datalist>
        <Field label="Patient Grade">
          <Choice value={grade} placeholder="Select grade" allowClear options={['General','VIP','Emergency']} onChange={setGrade}/>
        </Field>
        <Field label="Referred By">
          <input value={referredBy} onChange={e=>setReferredBy(e.target.value)} placeholder="Referring doctor / clinic"/>
        </Field>
        <Field label="Payment Category">
          <Choice value={paymentCategory} placeholder="Select category" allowClear options={['Direct','Insurance','Corporate','Government Scheme']} onChange={setPaymentCategory}/>
        </Field>
        <Field label="Insurance Applicable?">
          <span className="bw-check"><input type="checkbox" checked={insurance} onChange={e=>setInsurance(e.target.checked)}/> Yes</span>
        </Field>
        {insurance&&<Field label="Insurance Type" required>
          <Choice value={insuranceType} placeholder="Select insurance type" options={['Individual Health','Group Health','Corporate TPA','Family Floater']} onChange={setInsuranceType}/>
        </Field>}
      </div>
      <Field className="wide" label="Bill Notes">
        <textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Optional notes for this bill"/>
      </Field>
      <small>Bill number will be generated automatically upon saving.</small>
    </Section>

    <Section title={`Add Bill Items${billingType?` – ${billingType}`:''}`}>
      <div className="bw-form-grid four">
        <Field label="Item / Service Name" required>
          <input value={draftName} onChange={e=>handleServiceSelect(e.target.value)} placeholder="Service / test name" list="service-list"/>
        </Field>
        <datalist id="service-list">
          {lookups.services.map(s=><option key={s.code} value={s.name}>{s.category} · {money(s.rate)}</option>)}
        </datalist>
        <Field label="Quantity" required>
          <input type="number" min="1" value={draftQty} onChange={e=>setDraftQty(e.target.value===''?'':Math.max(0,Number(e.target.value)))}/>
        </Field>
        <Field label="Unit Rate (₹)" required>
          <input type="number" min="0" value={draftRate} onChange={e=>setDraftRate(e.target.value===''?'':Math.max(0,Number(e.target.value)))} placeholder="0.00"/>
        </Field>
        <Field label="Discount (₹)">
          <input type="number" min="0" value={draftDiscount} onChange={e=>setDraftDiscount(e.target.value===''?'':Math.max(0,Number(e.target.value)))} placeholder="0.00"/>
        </Field>
        <Field label="Earning Doctor">
          <input value={draftDoctor} onChange={e=>setDraftDoctor(e.target.value)} placeholder="Doctor (optional)" list="doctor-list"/>
        </Field>
        <Field label="Doctor Share (₹)">
          <input type="number" min="0" value={draftDoctorAmount} onChange={e=>setDraftDoctorAmount(e.target.value===''?'':Math.max(0,Number(e.target.value)))} placeholder="0.00"/>
        </Field>
      </div>
      {draftName.trim()&&draftError&&<small className="bw-error">{draftError}</small>}
      <div className="bw-inline-actions">
        <button onClick={clearDraft}>Clear</button>
        <button className="bw-soft" disabled={!!draftError} onClick={addItem}>Add Item</button>
      </div>
    </Section>

    <Section title="Bill Items">
      {items.length===0?<div className="bw-empty">No billing items added yet. Enter items above and click "Add Item".</div>:<table className="bw-items">
        <thead><tr><th>Item</th><th>Qty</th><th>Rate</th><th>Discount</th><th>Earning Doctor</th><th>Amount</th><th/></tr></thead>
        <tbody>
          {items.map((i,n)=><tr key={n}>
            <td>{i.name}</td>
            <td>{i.qty}</td>
            <td>{money(i.rate)}</td>
            <td>{money(i.discount)}</td>
            <td>{i.earningDoctor?`${i.earningDoctor}${i.earningDoctorAmount!==undefined?` · ${money(i.earningDoctorAmount)}`:''}`:'—'}</td>
            <td>{money(i.qty*i.rate-i.discount)}</td>
            <td><button className="bw-link" onClick={()=>setItems(x=>x.filter((_,k)=>k!==n))}>Remove</button></td>
          </tr>)}
        </tbody>
      </table>}
      <div className="bw-totals">
        <span>Gross Total <b>{money(grossTotal)}</b></span>
        <span>Total Discount <b>{money(totalDiscount)}</b></span>
        <span>Net Payable <b>{money(netPayable)}</b></span>
      </div>
    </Section>

    {showErrors&&missing.length>0&&<Alert type="warning" showIcon message={`Please complete: ${missing.join(', ')}.`}/>}
    <div className="bw-bottom-actions">
      <button onClick={()=>setItems([])}>Clear Bill</button>
      <button onClick={()=>printBill({id:'Unsaved draft',date:billDate,type:billingType,patientId,patient,doctor:doctorName,opIpNumber,insurance:false,insuranceType:'',gross:grossTotal,discount:totalDiscount,paid:0,status:'Pending',items,notes})}>Preview / Print draft</button>
      <button className="bw-primary" disabled={saving} onClick={()=>void submit(true)}>{saving?'Saving…':'Save & Collect Payment'}</button>
      <button className="bw-primary" disabled={saving} onClick={()=>void submit(false)}>{saving?'Saving…':'Save Bill'}</button>
      <button onClick={onBack}>Cancel</button>
    </div>
  </div>
}

/* ─────────────────────────────────────────────────────────────────────────────
   4. REFUNDS LIST
───────────────────────────────────────────────────────────────────────────── */
function RefundsPage({rows,onReview,onProcess}:{rows:RefundRecord[];onReview:(refund:RefundRecord)=>void;onProcess:(refund:RefundRecord)=>void}){
  const [search,setSearch]=useState('')
  const [statusFilter,setStatusFilter]=useState('All Statuses')
  const counts={pending:rows.filter(r=>r.status==='Pending Approval').length,approved:rows.filter(r=>r.status==='Approved').length,done:rows.filter(r=>r.status==='Completed').length};
  const shown=rows.filter(r=>(r.id+' '+r.billId+' '+r.patient).toLowerCase().includes(search.toLowerCase())&&(statusFilter==='All Statuses'||r.status===statusFilter));
  return <>
    <div className="bw-metrics">
      <article><span>Total Requests</span><strong>{rows.length}</strong></article>
      <article><span>Pending Approval</span><strong>{String(counts.pending).padStart(2,'0')}</strong></article>
      <article><span>Approved – Pending Payout</span><strong>{String(counts.approved).padStart(2,'0')}</strong></article>
      <article><span>Completed Refunds</span><strong>{String(counts.done).padStart(2,'0')}</strong></article>
    </div>
    <div className="bw-filters refund">
      <AntInput prefix={<SearchOutlined/>} value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search Refund ID / Bill No. / Patient Name"/>
      <AntSelect showSearch optionFilterProp="label" value={statusFilter} onChange={setStatusFilter} options={['All Statuses','Pending Approval','Approved','Completed','Rejected'].map(v=>({value:v,label:v}))}/>
    </div>
    <div className="bw-table-card">
      <h3>Refund Requests</h3>
      <div className="bw-table-scroll">
        <table>
          <thead><tr><th>Refund ID</th><th>Date</th><th>Bill No.</th><th>Patient</th><th>Refund Amount</th><th>Reason</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {shown.length===0&&<tr><td colSpan={8} className="bw-empty">No refund requests found.</td></tr>}
            {shown.map(refund=><tr key={refund.id}><td>{refund.id}</td><td>{refund.date}</td><td>{refund.billId}</td><td>{refund.patient}</td><td>{money(refund.amount)}</td><td>{refund.reason}</td><td><Status value={refund.status}/></td><td><AntButton type="link" size="small" icon={<FileSearchOutlined/>} onClick={()=>onReview(refund)}>View</AntButton>{refund.status==='Approved'&&<AntButton type="link" size="small" icon={<TransactionOutlined/>} onClick={()=>onProcess(refund)}>Process</AntButton>}</td></tr>)}
          </tbody>
        </table>
      </div>
    </div>
  </>
}

/* ─────────────────────────────────────────────────────────────────────────────
   5. NEW REFUND REQUEST (Fully Controlled Inputs)
───────────────────────────────────────────────────────────────────────────── */
function NewRefund({bills,refunds,saving,onCancel,onSubmit}:{
  bills:BillRecord[];
  refunds:RefundRecord[];
  saving:boolean;
  onCancel:()=>void;
  onSubmit:(data:{billId:string;receiptNo?:string;patient:string;originalPaymentMode:string;amount:number;reason:string;submitTo:string;remarks:string})=>void;
}){
  const paidBills=bills.filter(b=>b.paid>0)
  const [billId,setBillId]=useState('')
  const [receipt,setReceipt]=useState('')
  const [patient,setPatient]=useState('')
  const [paymentMode,setPaymentMode]=useState('')
  const [receipts,setReceipts]=useState<{receiptNo:string;amount:number;mode:string;date:string}[]>([])
  const [amount,setAmount]=useState<number|''>('')
  const [reason,setReason]=useState('')
  const [submitTo,setSubmitTo]=useState('')
  const [remarks,setRemarks]=useState('')

  const selected=bills.find(b=>b.id===billId)
  const originalAmount=selected?.paid??0
  const alreadyRequested=refunds.filter(r=>r.billId===billId&&r.status!=='Rejected').reduce((s,r)=>s+r.amount,0)
  const eligible=Math.max(0,originalAmount-alreadyRequested)
  const requested=Number(amount)||0

  function handleBillSelect(selectedId:string){
    setBillId(selectedId);
    setReceipts([]);
    const found=bills.find(b=>b.id===selectedId);
    if(found){
      setPatient(found.patient);
      api.get<{payments:{receiptNo:string;amount:number;mode:string;date:string}[]}>(`/billing/bills/${encodeURIComponent(found.id)}`).then(detail=>{
        setReceipts(detail.payments);
        if(detail.payments[0]){setReceipt(detail.payments[0].receiptNo);setPaymentMode(detail.payments[0].mode)}
      }).catch(()=>{});
    }
  }

  function handleReceiptSelect(receiptNo:string){
    setReceipt(receiptNo);
    const r=receipts.find(x=>x.receiptNo===receiptNo);
    if(r)setPaymentMode(r.mode);
  }

  const amountError=requested<=0?'':requested>eligible?`Cannot exceed the eligible balance of ${money(eligible)}.`:''
  const ready=!!selected&&!!patient.trim()&&!!reason&&!!submitTo&&!!remarks.trim()&&requested>0&&!amountError

  return <div className="bw-form-page">
    <Section title="Original Payment Information">
      <div className="bw-form-grid four">
        <Field label="Select Bill / Enter Bill No." required>
          <input value={billId} onChange={e=>handleBillSelect(e.target.value)} placeholder="Bill number with a collected payment" list="bills-list"/>
        </Field>
        <datalist id="bills-list">
          {paidBills.map(b=><option key={b.id} value={b.id}>{b.patient} · {money(b.paid)} paid</option>)}
        </datalist>
        <Field label="Receipt Number">
          <input value={receipt} onChange={e=>handleReceiptSelect(e.target.value)} placeholder="Receipt No." list="receipts-list"/>
        </Field>
        <datalist id="receipts-list">
          {receipts.map(r=><option key={r.receiptNo} value={r.receiptNo}>{r.date} · {r.mode} · {money(r.amount)}</option>)}
        </datalist>
        <Field label="Patient Name" required>
          <input value={patient} onChange={e=>setPatient(e.target.value)} placeholder="Patient name"/>
        </Field>
        <Field label="Original Payment Mode">
          <Choice value={paymentMode} placeholder="Select payment mode" options={['Cash','UPI','Card','Bank Transfer','Insurance']} onChange={setPaymentMode}/>
        </Field>
      </div>
      {billId&&!selected&&<small className="bw-error">Bill {billId} was not found.</small>}
    </Section>

    <Section title="Payment Summary">
      <div className="bw-form-grid two">
        <Field label="Requested Refund Amount (₹)" required>
          <input type="number" min="1" max={eligible} value={amount} onChange={e=>setAmount(e.target.value===''?'':Number(e.target.value))} placeholder="0.00"/>
        </Field>
      </div>
      {amountError&&<small className="bw-error">{amountError}</small>}
      <div className="bw-summary">
        <article><span>Amount Collected on Bill</span><strong>{money(originalAmount)}</strong></article>
        <article><span>Eligible Refund Balance</span><strong>{money(eligible)}</strong></article>
        <article><span>Requested Refund</span><strong>{money(requested)}</strong></article>
      </div>
    </Section>

    <Section title="Refund Request Details">
      <div className="bw-form-grid three">
        <Field label="Refund Reason" required>
          <Choice value={reason} placeholder="Select reason" options={['Duplicate Payment','Service Cancelled','Overpayment','Patient Discharged Early','Billing Adjustment','Other']} onChange={setReason}/>
        </Field>
        <Field label="Submit For Approval To" required>
          <Choice value={submitTo} placeholder="Select approver" options={['Billing Manager','Finance Manager','Hospital Administrator']} onChange={setSubmitTo}/>
        </Field>
        <Field className="wide" label="Refund Remarks" required>
          <textarea value={remarks} onChange={e=>setRemarks(e.target.value)} placeholder="Explain why this refund is being requested..."/>
        </Field>
      </div>
    </Section>

    <div className="bw-bottom-actions">
      <button onClick={onCancel}>Cancel</button>
      <button className="bw-primary" disabled={!ready||saving} onClick={()=>onSubmit({billId,receiptNo:receipt.trim()||undefined,patient:patient.trim(),originalPaymentMode:paymentMode,amount:requested,reason,submitTo,remarks:remarks.trim()})}>{saving?'Saving…':'Submit for Approval'}</button>
    </div>
  </div>
}

/* ─────────────────────────────────────────────────────────────────────────────
   6. REFUND REVIEW & DECISION
───────────────────────────────────────────────────────────────────────────── */
function RefundReview({refund,remarks,setRemarks,onBack,onReject,onApprove}:{refund:RefundRecord;remarks:string;setRemarks:(v:string)=>void;onBack:()=>void;onReject:()=>void;onApprove:()=>void}){
  const [checks,setChecks]=useState([false,false,false,false]);
  const pending=refund.status==='Pending Approval';
  const labels=['Original payment confirmed','Refund eligibility and balance checked','Duplicate refund request checked','Supporting reason reviewed'];
  return <section className="bw-refund-review" aria-labelledby="refund-review-title">
    <div className="bw-review-head">
      <div><h2 id="refund-review-title">Refund Review – {refund.id}</h2><p>Requested by Billing Staff · {refund.date} · <Status value={refund.status}/></p></div>
      <AntButton icon={<RollbackOutlined/>} onClick={onBack}>Back to refunds</AntButton>
    </div>
    <dl className="bw-review-details">
      <div><dt>Patient</dt><dd>{refund.patient}</dd></div>
      <div><dt>Bill No.</dt><dd>{refund.billId}</dd></div>
      <div><dt>Refund Requested</dt><dd>{money(refund.amount)}</dd></div>
      <div><dt>Reason</dt><dd>{refund.reason}</dd></div>
    </dl>
    <fieldset className="bw-review-checks" disabled={!pending}>
      <legend>Review Checklist</legend>
      {labels.map((label,index)=><Checkbox key={label} checked={checks[index]} disabled={!pending} onChange={event=>setChecks(all=>all.map((value,i)=>i===index?event.target.checked:value))}>{label}</Checkbox>)}
    </fieldset>
    <Field label="Reviewer Remarks">
      <textarea value={remarks} disabled={!pending} onChange={event=>setRemarks(event.target.value)} placeholder="Enter approval or rejection remarks..."/>
    </Field>
    <div className="bw-review-actions">
      {pending?<><AntButton danger icon={<RollbackOutlined/>} onClick={onReject}>Reject</AntButton><AntButton type="primary" icon={<FileDoneOutlined/>} disabled={!checks.every(Boolean)} onClick={onApprove}>Approve Refund</AntButton></>:<AntButton type="primary" onClick={onBack}>Done</AntButton>}
    </div>
  </section>
}

function RefundDecisionModal({kind,refund,reason,setReason,onClose,onConfirm}:{kind:Exclude<RefundDialog,null>;refund:RefundRecord;reason:string;setReason:(v:string)=>void;onClose:()=>void;onConfirm:()=>void}){
  const approving=kind==='approve';
  return <div className="bw-overlay" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}>
    <div className="bw-modal bw-decision-modal" role="dialog" aria-modal="true">
      <button className="bw-close" onClick={onClose} aria-label="Close"><X size={16}/></button>
      <h2>{approving?'Approve Refund':'Reject Refund Request'}</h2>
      {approving?<p className="bw-confirm-copy">Confirm approval of <strong>{money(refund.amount)}</strong> for refund request <strong>{refund.id}</strong>?</p>:<Field label="Rejection Reason" required><textarea autoFocus value={reason} onChange={e=>setReason(e.target.value)} placeholder="Enter reason for rejection..."/></Field>}
      <div className="bw-decision-actions">
        <button className="bw-secondary" onClick={onClose}>Cancel</button>
        <button className={approving?'bw-primary':'bw-danger'} disabled={!approving&&!reason.trim()} onClick={onConfirm}>{approving?'Confirm Approval':'Reject Request'}</button>
      </div>
    </div>
  </div>
}

function ProcessRefundModal({refund,onClose,onConfirm}:{refund:RefundRecord;onClose:()=>void;onConfirm:(ref:string,mode:string)=>void}){
  const [mode,setMode]=useState(refund.originalPaymentMode||'');
  const [reference,setReference]=useState('');
  return <div className="bw-overlay" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}>
    <div className="bw-modal bw-process-modal" role="dialog" aria-modal="true">
      <button className="bw-close" onClick={onClose} aria-label="Close"><X size={16}/></button>
      <h2>Process Refund</h2>
      <p className="bw-refund-id">Refund ID: <strong>{refund.id}</strong></p>
      <div className="bw-process-grid">
        <Field label="Approved Amount"><AntInput value={money(refund.amount)} readOnly/></Field>
        <Field label="Refund Mode" required><AntSelect showSearch optionFilterProp="label" value={mode||undefined} placeholder="Select refund mode" onChange={setMode} options={['Cash','UPI','Card','Bank Transfer','Cheque'].map(value=>({value,label:value}))}/></Field>
        <Field className="wide" label="Transaction Reference" required><AntInput value={reference} onChange={e=>setReference(e.target.value)} placeholder="UPI ref / NEFT UTR / cash voucher no."/></Field>
      </div>
      <div className="bw-decision-actions">
        <AntButton onClick={onClose}>Cancel</AntButton>
        <AntButton type="primary" icon={<TransactionOutlined/>} disabled={!mode||!reference.trim()} onClick={()=>onConfirm(reference.trim(),mode)}>Confirm Refund</AntButton>
      </div>
    </div>
  </div>
}

function RefundReceipt({refund,onBack}:{refund:RefundRecord;onBack:()=>void}){
  return <section className="bw-refund-receipt">
    <div className="bw-card-title bw-card-title-row"><div><h2>Refund Receipt</h2><p>Completed · {refund.id}</p></div><Status value="Completed"/></div>
    <dl className="bw-receipt-grid">
      <div><dt>Refund ID</dt><dd>{refund.id}</dd></div>
      <div><dt>Original Bill</dt><dd>{refund.billId}</dd></div>
      <div><dt>Original Receipt</dt><dd>{refund.receiptNo||'—'}</dd></div>
      <div><dt>Patient</dt><dd>{refund.patient}</dd></div>
      <div><dt>Refunded Amount</dt><dd>{money(refund.amount)}</dd></div>
      <div><dt>Amount in words</dt><dd>{numberToWords(refund.amount)}</dd></div>
      <div><dt>Refund Mode</dt><dd>{refund.refundMode||'—'}</dd></div>
      <div><dt>Transaction Reference</dt><dd>{refund.transactionReference||'—'}</dd></div>
      <div><dt>Reason</dt><dd>{refund.reason}</dd></div>
      <div><dt>Refund Date</dt><dd>{refund.processedDate||'—'}</dd></div>
    </dl>
    <div className="bw-receipt-actions">
      <AntButton icon={<RollbackOutlined/>} onClick={onBack}>Back to refunds</AntButton>
      <span/>
      <AntButton onClick={()=>window.print()}>Print</AntButton>
      <AntButton type="primary" icon={<FileDoneOutlined/>} onClick={()=>window.print()}>Download PDF</AntButton>
    </div>
  </section>
}

/* ─────────────────────────────────────────────────────────────────────────────
   7. CREDIT & OUTSTANDING
───────────────────────────────────────────────────────────────────────────── */
function CreditOverview({tab,setTab,accounts,creditBills,onView,onViewCredit,onRequestCredit}:{tab:CreditTab;setTab:(tab:CreditTab)=>void;accounts:CreditAccount[];creditBills:CreditBillItem[];onView:(account:CreditAccount)=>void;onViewCredit:(record:CreditBillItem)=>void;onRequestCredit:()=>void}){
  const [search,setSearch]=useState('')
  const rows=accounts.filter(a=>(a.id+' '+a.patient).toLowerCase().includes(search.toLowerCase()));
  const creditRows=creditBills.filter(c=>(c.creditId+' '+c.billId+' '+c.patient).toLowerCase().includes(search.toLowerCase()));
  const totalOutstanding=accounts.reduce((s,a)=>s+Math.max(0,a.net-a.paid),0);

  return <div className="bw-credit-page">
    <div className="bw-credit-tabs" role="tablist">
      {([['overview','Overview'],['outstanding','Outstanding Bills'],['credit-bills','Credit Bills']] as const).map(([key,label])=><button key={key} className={tab===key?'active':''} onClick={()=>setTab(key)}>{label}</button>)}
    </div>
    {tab==='overview'&&<div className="bw-report-metrics">
      <article><span>Total Outstanding</span><strong>{money(totalOutstanding)}</strong></article>
      <article><span>Active Credit Bills</span><strong>{creditBills.length}</strong></article>
      <article><span>Accounts with Balance</span><strong>{accounts.filter(a=>a.net>a.paid).length}</strong></article>
    </div>}
    <div className="bw-credit-filters">
      <AntInput prefix={<SearchOutlined/>} value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search bill / patient name"/>
    </div>
    <section className="bw-table-card">
      <div className="bw-table-heading">
        <h3>{tab==='overview'?'Recent Outstanding & Credit Bills':tab==='outstanding'?'Recent Outstanding Bills':'Credit Bills Management'}</h3>
        {tab==='credit-bills'&&<AntButton type="primary" icon={<PlusOutlined/>} onClick={onRequestCredit}>Request Credit</AntButton>}
      </div>
      <div className="bw-table-scroll">
        {tab==='credit-bills'?<table>
          <thead><tr><th>Credit ID</th><th>Bill No.</th><th>Patient</th><th>Approved</th><th>Settled</th><th>Balance</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>{creditRows.map(r=><tr key={r.creditId}><td>{r.creditId}</td><td>{r.billId}</td><td>{r.patient}</td><td>{money(r.approved)}</td><td>{money(r.settled)}</td><td>{money(Math.max(0,r.approved-r.settled))}</td><td><Status value={r.status}/></td><td><AntButton type="link" size="small" icon={<FileSearchOutlined/>} onClick={()=>onViewCredit(r)}>View</AntButton></td></tr>)}</tbody>
        </table>:<table>
          <thead><tr><th>Bill No.</th><th>Patient</th>{tab==='overview'&&<th>Billing Type</th>}<th>Net</th><th>Paid</th><th>{tab==='overview'?'Outstanding':'Balance'}</th><th>Due Date</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>{rows.map(a=><tr key={a.id}><td>{a.id}</td><td>{a.patient}</td>{tab==='overview'&&<td>{a.type}</td>}<td>{money(a.net)}</td><td>{money(a.paid)}</td><td>{money(Math.max(0,a.net-a.paid))}</td><td>{a.due}</td><td><Status value={a.status}/></td><td><AntButton type="link" size="small" icon={<FileSearchOutlined/>} onClick={()=>onView(a)}>View</AntButton></td></tr>)}</tbody>
        </table>}
      </div>
    </section>
  </div>
}

function OutstandingDetails({account,onBack,onPay,onStatement}:{account:CreditAccount;onBack:()=>void;onPay:()=>void;onStatement:()=>void}){
  const balance=Math.max(0,account.net-account.paid);
  return <section className="bw-outstanding-detail">
    <div className="bw-detail-title"><div><strong>{account.id}</strong><i>•</i><strong>{account.patient}</strong></div><Status value={balance===0?'Paid':'Unpaid'}/></div>
    <div className="bw-bill-information">
      <h3>Bill Information</h3>
      <dl>
        <div><dt>Patient</dt><dd>{account.patient}</dd></div>
        <div><dt>Patient ID</dt><dd>{account.patientId}</dd></div>
        <div><dt>Billing Type</dt><dd>{account.type}</dd></div>
        <div><dt>Due Date</dt><dd>{account.due}</dd></div>
        <div><dt>Bill Status</dt><dd>{account.status}</dd></div>
      </dl>
    </div>
    <div className="bw-balance-cards">
      <article><span>Net Bill</span><strong>{money(account.net)}</strong></article>
      <article><span>Paid Amount</span><strong>{money(account.paid)}</strong></article>
      <article><span>Balance Due</span><strong>{money(balance)}</strong></article>
    </div>
    <div className="bw-detail-actions">
      <AntButton icon={<RollbackOutlined/>} onClick={onBack}>Back</AntButton>
      <span/>
      <AntButton onClick={onStatement}>View Statement</AntButton>
      <AntButton type="primary" icon={<TransactionOutlined/>} onClick={onPay}>Collect Payment</AntButton>
    </div>
  </section>
}

/* ─────────────────────────────────────────────────────────────────────────────
   8. NEW CREDIT REQUEST (Fully Controlled Inputs)
───────────────────────────────────────────────────────────────────────────── */
function NewCreditRequest({bills,saving,onCancel,onSubmit}:{
  bills:BillRecord[];
  saving:boolean;
  onCancel:()=>void;
  onSubmit:(data:NewCreditInput)=>void;
}){
  const unpaidBills=bills.filter(b=>b.status!=='Cancelled'&&b.gross-b.discount>b.paid);
  const [selectedBillId,setSelectedBillId]=useState('')
  const [opIpNumber,setOpIpNumber]=useState('')
  const [requestDate,setRequestDate]=useState(()=>new Date().toISOString().slice(0,10))
  const [category,setCategory]=useState('')
  const [creditAmount,setCreditAmount]=useState<number|''>('')
  const [dueDate,setDueDate]=useState('')
  const [terms,setTerms]=useState('')
  const [payer,setPayer]=useState('')
  const [payerDetails,setPayerDetails]=useState('')
  const [reason,setReason]=useState('')
  const [justification,setJustification]=useState('')
  const [confirmed,setConfirmed]=useState(false)

  const bill=bills.find(x=>x.id===selectedBillId)
  const outstanding=bill?Math.max(0,(bill.gross-bill.discount)-bill.paid):0
  const amount=Number(creditAmount)||0

  function onBillSelect(id:string){
    setSelectedBillId(id);
    const b=bills.find(x=>x.id===id);
    if(b){
      setOpIpNumber(b.opIpNumber||'');
      setCreditAmount(Math.max(0,(b.gross-b.discount)-b.paid));
    }
  }

  function onTermsSelect(value:string){
    setTerms(value);
    const days=parseInt(value,10);
    if(days&&requestDate){
      const d=new Date(requestDate+'T00:00:00Z');
      d.setUTCDate(d.getUTCDate()+days);
      setDueDate(d.toISOString().slice(0,10));
    }
  }

  const amountError=amount<=0?'':amount>outstanding?`Cannot exceed the outstanding balance of ${money(outstanding)}.`:''
  const dueError=dueDate&&requestDate&&dueDate<requestDate?'Due date cannot be before the request date.':''
  const ready=!!bill&&!!requestDate&&!!category&&amount>0&&!amountError&&!!dueDate&&!dueError&&!!terms&&!!payer&&(payer==='Patient'||!!payerDetails.trim())&&!!reason&&!!justification.trim()&&confirmed

  return <div className="bw-credit-request">
    <Section title="1. Bill Selection">
      <div className="bw-form-grid two">
        <Field label="Select Bill / Enter Bill No." required>
          <input value={selectedBillId} onChange={e=>onBillSelect(e.target.value)} placeholder="Choose or type Bill No." list="credit-bills-list"/>
        </Field>
        <datalist id="credit-bills-list">
          {unpaidBills.map(b=><option key={b.id} value={b.id}>{b.patient} · Outstanding: {money(Math.max(0,(b.gross-b.discount)-b.paid))}</option>)}
        </datalist>
        <Field label="OP / IP Number">
          <input value={opIpNumber} onChange={e=>setOpIpNumber(e.target.value)} placeholder="Encounter / admission number"/>
        </Field>
      </div>
      {selectedBillId&&!bill&&<small className="bw-error">Bill {selectedBillId} was not found.</small>}
      <div className="bw-request-summary four">
        <article><span>Patient Name</span><strong>{bill?.patient||'—'}</strong></article>
        <article><span>Patient ID</span><strong>{bill?.patientId||'—'}</strong></article>
        <article><span>Billing Type</span><strong>{bill?.type||'—'}</strong></article>
        <article><span>Outstanding Balance</span><strong>{money(outstanding)}</strong></article>
      </div>
    </Section>

    <Section title="2. Credit Parameters">
      <div className="bw-form-grid three">
        <Field label="Request Date" required>
          <input type="date" value={requestDate} onChange={e=>setRequestDate(e.target.value)}/>
        </Field>
        <Field label="Credit Category" required>
          <Choice value={category} placeholder="Select category" options={['Patient Credit','Corporate Credit','Insurance Credit','Staff Family Credit']} onChange={setCategory}/>
        </Field>
        <Field label="Requested Credit Amount (₹)" required>
          <input type="number" min="1" max={outstanding} value={creditAmount} onChange={e=>setCreditAmount(e.target.value===''?'':Number(e.target.value))} placeholder="0.00"/>
        </Field>
        <Field label="Payment Terms" required>
          <Choice value={terms} placeholder="Select terms" options={['15 Days','30 Days','45 Days','60 Days']} onChange={onTermsSelect}/>
        </Field>
        <Field label="Payment Due Date" required>
          <input type="date" value={dueDate} onChange={e=>setDueDate(e.target.value)}/>
        </Field>
        <Field label="Responsible Payer" required>
          <Choice value={payer} placeholder="Select payer" options={['Patient','Family / Guardian','Employer','Insurance']} onChange={setPayer}/>
        </Field>
      </div>
      {amountError&&<small className="bw-error">{amountError}</small>}
      {dueError&&<small className="bw-error">{dueError}</small>}
      {payer&&payer!=='Patient'&&<Field label="Payer Contact / Guardian Details" required>
        <input value={payerDetails} onChange={e=>setPayerDetails(e.target.value)} placeholder="Enter payer name, relationship and phone number"/>
      </Field>}
    </Section>

    <Section title="3. Reason & Authorization">
      <div className="bw-form-grid">
        <Field label="Reason for Credit Request" required>
          <Choice value={reason} placeholder="Select reason" options={['Financial Hardship','Insurance Processing','Employer Guarantee','Emergency Treatment','Other']} onChange={setReason}/>
        </Field>
        <Field label="Justification / Supporting Remarks" required>
          <textarea value={justification} onChange={e=>setJustification(e.target.value)} placeholder="Provide detailed remarks for credit authorization..."/>
        </Field>
        <Checkbox checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}>
          I confirm the credit request details are accurate and comply with hospital credit policy.
        </Checkbox>
      </div>
    </Section>

    <div className="bw-bottom-actions">
      <AntButton onClick={onCancel}>Cancel</AntButton>
      <AntButton type="primary" icon={<FileDoneOutlined/>} loading={saving} disabled={!ready} onClick={()=>onSubmit({billId:selectedBillId,opIpNumber:opIpNumber.trim(),requestDate,category,amount,dueDate,terms,payer,payerDetails:payerDetails.trim(),reason,justification:justification.trim()})}>Submit for Approval</AntButton>
    </div>
  </div>
}

function CreditBillDetails({record,onBack,onStatement,onHistory,onSettle}:{record:CreditBillItem;onBack:()=>void;onStatement?:()=>void;onHistory:()=>void;onSettle:()=>void}){
  const balance=Math.max(0,record.approved-record.settled);
  return <section className="bw-outstanding-detail">
    <div className="bw-detail-title"><div><strong>{record.creditId} · {record.billId}</strong></div><Status value={record.status}/></div>
    <div className="bw-credit-detail-panel">
      <div>
        <h3>Patient &amp; Bill Information</h3>
        <dl>
          <div><dt>Patient</dt><dd>{record.patient}</dd></div>
          <div><dt>Patient ID</dt><dd>{record.patientId}</dd></div>
          <div><dt>Billing Type</dt><dd>{record.type}</dd></div>
          <div><dt>Bill Number</dt><dd>{record.billId}</dd></div>
          <div><dt>OP / IP Number</dt><dd>{record.opIpNumber||'—'}</dd></div>
        </dl>
      </div>
      <div>
        <h3>Credit Terms</h3>
        <dl>
          <div><dt>Approved Limit</dt><dd>{money(record.approved)}</dd></div>
          <div><dt>Category</dt><dd>{record.category||'—'}</dd></div>
          <div><dt>Request Date</dt><dd>{record.requestDate||'—'}</dd></div>
          <div><dt>Payment Terms</dt><dd>{record.terms||'—'}</dd></div>
          <div><dt>Due Date</dt><dd>{record.dueDate||'—'}</dd></div>
          <div><dt>Responsible Payer</dt><dd>{record.payer||'—'}{record.payerDetails?` · ${record.payerDetails}`:''}</dd></div>
          <div><dt>Reason</dt><dd>{record.reason||'—'}</dd></div>
          <div><dt>Status</dt><dd>{record.status}</dd></div>
        </dl>
      </div>
    </div>
    {record.justification&&<p className="bw-confirm-copy">{record.justification}</p>}
    <div className="bw-balance-cards four">
      <article><span>Credit Amount</span><strong>{money(record.approved)}</strong></article>
      <article><span>Settled Amount</span><strong>{money(record.settled)}</strong></article>
      <article><span>Outstanding Balance</span><strong>{money(balance)}</strong></article>
    </div>
    <div className="bw-detail-actions">
      <AntButton icon={<RollbackOutlined/>} onClick={onBack}>Back</AntButton>
      <span/>
      <AntButton onClick={onHistory}>Payment History</AntButton>
      {onStatement&&<AntButton onClick={onStatement}>View Statement</AntButton>}
      <AntButton type="primary" icon={<TransactionOutlined/>} disabled={balance<=0} onClick={onSettle}>Record Settlement</AntButton>
    </div>
  </section>
}

/* ─────────────────────────────────────────────────────────────────────────────
   9. SETTLEMENT MODAL (Fully Controlled Inputs)
───────────────────────────────────────────────────────────────────────────── */
function SettlementModal({record,onClose,onConfirm}:{
  record:CreditBillItem;
  onClose:()=>void;
  onConfirm:(data:{amount:number;mode:string;reference:string;remarks:string})=>void;
}){
  const max=Math.max(0,record.approved-record.settled);
  const [amount,setAmount]=useState<number|''>('');
  const [mode,setMode]=useState('');
  const [reference,setReference]=useState('');
  const [remarks,setRemarks]=useState('');
  const value=Number(amount)||0;

  return <div className="bw-overlay" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}>
    <div className="bw-modal bw-settlement-modal" role="dialog" aria-modal="true">
      <button className="bw-close" onClick={onClose} aria-label="Close"><X size={16}/></button>
      <div className="bw-modal-head"><h2>Record Credit Settlement</h2><Status value={record.status}/></div>
      <div className="bw-form-grid">
        <Field label="Credit ID"><input value={record.creditId} readOnly/></Field>
        <Field label="Patient Name"><input value={record.patient} readOnly/></Field>
        <Field label={`Settlement Amount (₹) · Balance ${money(max)}`} required>
          <input type="number" min="1" max={max} value={amount} onChange={e=>setAmount(e.target.value===''?'':Number(e.target.value))} placeholder="0.00"/>
        </Field>
        <Field label="Payment Mode" required>
          <Choice value={mode} placeholder="Select payment mode" options={['Cash','UPI','Card','Bank Transfer','Cheque']} onChange={setMode}/>
        </Field>
        <Field label="Transaction Reference" required>
          <input value={reference} onChange={e=>setReference(e.target.value)} placeholder="Transaction reference / Cheque No."/>
        </Field>
        <Field className="wide" label="Remarks">
          <textarea value={remarks} onChange={e=>setRemarks(e.target.value)} placeholder="Optional settlement remarks"/>
        </Field>
      </div>
      {value>max&&<small className="bw-error">Cannot exceed the remaining balance of {money(max)}.</small>}
      <div className="bw-modal-actions">
        <AntButton onClick={onClose}>Cancel</AntButton>
        <AntButton type="primary" icon={<FileDoneOutlined/>} disabled={value<=0||value>max||!mode||!reference.trim()} onClick={()=>onConfirm({amount:value,mode,reference:reference.trim(),remarks:remarks.trim()})}>Confirm &amp; Generate Receipt</AntButton>
      </div>
    </div>
  </div>
}

/* ─────────────────────────────────────────────────────────────────────────────
   10. RECEIPTS & STATEMENTS (Dynamic Data & Words)
───────────────────────────────────────────────────────────────────────────── */
function PaymentReceipt({bill,receiptNumber,amount,mode,reference,userName,onBack}:{
  bill:BillRecord;
  receiptNumber:string;
  amount:number;
  mode:string;
  reference:string;
  userName:string;
  onBack:()=>void;
}){
  const net=bill.gross-bill.discount;
  const remaining=Math.max(0,net-bill.paid);
  const now=new Date().toLocaleString('en-GB',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});

  return <section className="bw-document">
    <div className="bw-document-head">
      <div><h2>CDFC</h2><strong>PAYMENT RECEIPT</strong><small>Billing &amp; Accounts Department</small></div>
      <div><strong>PAID</strong><small>Generated successfully</small></div>
    </div>
    <DocumentSection title="Receipt Information" items={[
      ['Receipt Number',receiptNumber],
      ['Receipt Date & Time',now],
      ['Bill Number',bill.id],
      ['Billing Type',bill.type]
    ]}/>
    <DocumentSection title="Patient Information" items={[
      ['Patient Name',bill.patient],
      ['Patient ID',bill.patientId],
      ['Collected By',userName]
    ]}/>
    <DocumentSection title="Payment Details" items={[
      ['Payment Mode',mode],
      ['Transaction Reference',reference||'—'],
      ['Payment Status','Successful']
    ]}/>
    <div className="bw-receipt-summary">
      <span>Bill Net Amount<strong>{money(net)}</strong></span>
      <span>Amount Received<strong>{money(amount)}</strong></span>
      <span>Remaining Balance<strong>{money(remaining)}</strong></span>
    </div>
    <p className="bw-amount-words">Amount in words: {numberToWords(amount)}</p>
    <small>This is a computer-generated receipt. Keep it for your records.</small>
    <div className="bw-document-actions">
      <AntButton icon={<RollbackOutlined/>} onClick={onBack}>Back</AntButton>
      <span/>
      <AntButton onClick={()=>printBill(bill,{number:receiptNumber,method:mode,reference,staff:userName,amount})}>Print Receipt</AntButton>
      <AntButton type="primary" icon={<FileDoneOutlined/>} onClick={()=>printBill(bill,{number:receiptNumber,method:mode,reference,staff:userName,amount})}>Download PDF</AntButton>
    </div>
  </section>
}

function SettlementReceipt({record,receiptNo,amount,mode,reference,userName,onBack}:{
  record:CreditBillItem;
  receiptNo:string;
  amount:number;
  mode:string;
  reference:string;
  userName:string;
  onBack:()=>void;
}){
  const remaining=Math.max(0,record.approved-record.settled);
  const now=new Date().toLocaleString('en-GB',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});

  return <section className="bw-document">
    <div className="bw-document-head">
      <div><h2>CDFC</h2><strong>CREDIT SETTLEMENT RECEIPT</strong><small>Billing &amp; Accounts Department</small></div>
      <div><strong>SETTLED</strong><small>Generated successfully</small></div>
    </div>
    <DocumentSection title="Receipt Information" items={[
      ['Settlement Receipt',receiptNo],
      ['Receipt Date & Time',now],
      ['Bill Number',record.billId],
      ['Credit ID',record.creditId]
    ]}/>
    <DocumentSection title="Patient Information" items={[
      ['Patient Name',record.patient],
      ['Patient ID',record.patientId],
      ['Collected By',userName]
    ]}/>
    <DocumentSection title="Settlement Details" items={[
      ['Payment Mode',mode],
      ['Transaction Reference',reference],
      ['Settlement Status','Successful']
    ]}/>
    <div className="bw-receipt-summary">
      <span>Approved Credit<strong>{money(record.approved)}</strong></span>
      <span>Settlement Received<strong>{money(amount)}</strong></span>
      <span>Remaining Credit Balance<strong>{money(remaining)}</strong></span>
    </div>
    <p className="bw-amount-words">Amount in words: {numberToWords(amount)}</p>
    <small>This is a computer-generated receipt. Keep it for your records.</small>
    <div className="bw-document-actions">
      <AntButton icon={<RollbackOutlined/>} onClick={onBack}>Back</AntButton>
      <span/>
      <AntButton onClick={()=>window.print()}>Print Receipt</AntButton>
      <AntButton type="primary" icon={<FileDoneOutlined/>} onClick={()=>window.print()}>Download PDF</AntButton>
    </div>
  </section>
}

function DocumentSection({title,items}:{title:string;items:Array<[string,string]>}){
  return <section className="bw-document-section"><h3>{title}</h3><dl>{items.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></section>
}

function OutstandingStatement({account,onBack}:{account:CreditAccount;onBack:()=>void}){
  return <section className="bw-statement">
    <h2>Statement for {account.id} · {account.patient}</h2>
    <div className="bw-table-scroll">
      <table>
        <thead><tr><th>Particulars</th><th>Amount</th></tr></thead>
        <tbody>
          <tr><td>Net Bill Amount</td><td>{money(account.net)}</td></tr>
          <tr><td>Total Collections</td><td>{money(account.paid)}</td></tr>
          <tr><td>Outstanding Balance</td><td>{money(Math.max(0,account.net-account.paid))}</td></tr>
        </tbody>
      </table>
    </div>
    <div className="bw-document-actions">
      <AntButton icon={<RollbackOutlined/>} onClick={onBack}>Back</AntButton>
      <span/>
      <AntButton onClick={()=>window.print()}>Print</AntButton>
      <AntButton type="primary" icon={<FileDoneOutlined/>} onClick={()=>window.print()}>Download PDF</AntButton>
    </div>
  </section>
}

function PaymentHistory({record,onBack}:{record:CreditBillItem;onBack:()=>void}){
  const [rows,setRows]=useState<{receiptNo:string;date:string;amount:number;mode:string;reference:string;remarks:string;receivedBy:string}[]>([])
  const [error,setError]=useState('')
  useEffect(()=>{
    api.get<typeof rows>(`/billing/credit-bills/${encodeURIComponent(record.creditId)}/settlements`).then(setRows).catch(e=>setError(errorText(e,'Settlement history could not be loaded.')));
  },[record.creditId])
  return <section className="bw-statement">
    <h2>Payment History · {record.creditId} · {record.billId}</h2>
    {error&&<Alert type="error" showIcon message={error}/>}
    <div className="bw-table-scroll">
      <table>
        <thead><tr><th>Receipt No.</th><th>Date</th><th>Mode</th><th>Reference</th><th>Received By</th><th>Remarks</th><th>Amount</th></tr></thead>
        <tbody>
          {rows.length===0&&!error&&<tr><td colSpan={7} className="bw-empty">No settlements recorded yet.</td></tr>}
          {rows.map(r=><tr key={r.receiptNo}><td>{r.receiptNo}</td><td>{r.date}</td><td>{r.mode}</td><td>{r.reference||'—'}</td><td>{r.receivedBy||'—'}</td><td>{r.remarks||'—'}</td><td>{money(r.amount)}</td></tr>)}
        </tbody>
      </table>
    </div>
    <div className="bw-receipt-summary">
      <span>Approved Credit<strong>{money(record.approved)}</strong></span>
      <span>Total Settled<strong>{money(record.settled)}</strong></span>
      <span>Remaining Balance<strong>{money(Math.max(0,record.approved-record.settled))}</strong></span>
    </div>
    <div className="bw-document-actions">
      <AntButton icon={<RollbackOutlined/>} onClick={onBack}>Back</AntButton>
    </div>
  </section>
}

/* ─────────────────────────────────────────────────────────────────────────────
   11. REPORTS & DAY-END (Server Calculations)
───────────────────────────────────────────────────────────────────────────── */
type CollectionReport={totalCollection:number;totalReceipts:number;cashCollection:number;digitalCollection:number;modes:{name:string;amount:number}[];transactions:{receipt:string;date:string;patient:string;bill:string;type:string;mode:string;cashier:string;amount:number;status:string}[]}
type DayEndSummary={date:string;grossCollection:number;refundsPaid:number;netCollection:number;cashCollection:number;digitalCollection:number;receiptCount:number;closed:{closedBy:string;closedAt:string;remarks:string}|null}

function ReportPage({version}:{version:number}){
  const [report,setReport]=useState<CollectionReport|null>(null)
  const [error,setError]=useState('')
  useEffect(()=>{
    setError('');
    api.get<CollectionReport>('/billing/reports/collection').then(setReport).catch(e=>setError(errorText(e,'Collection report could not be loaded.')));
  },[version])

  if(error)return <Alert type="error" showIcon message={error}/>
  if(!report)return <Alert type="info" showIcon message="Loading collection report…"/>
  const max=Math.max(1,...report.modes.map(m=>m.amount));

  return <div className="bw-collection-report">
    <div className="bw-report-metrics">
      <article><span>Total Collection</span><strong>{money(report.totalCollection)}</strong></article>
      <article><span>Total Receipts</span><strong>{report.totalReceipts}</strong></article>
      <article><span>Cash Collection</span><strong>{money(report.cashCollection)}</strong></article>
      <article><span>Digital Collection</span><strong>{money(report.digitalCollection)}</strong></article>
    </div>
    <section className="bw-report-card">
      <h2>Collection by Payment Mode</h2>
      <div className="bw-column-chart">
        {report.modes.map(m=><div className="bw-column" key={m.name}>
          <span>{money(m.amount)}</span>
          <i style={{height:`${Math.max(18,Math.round(m.amount/max*140))}px`}}/>
          <b>{m.name}</b>
        </div>)}
      </div>
    </section>
    <section className="bw-report-card">
      <h2>Recent Collections</h2>
      <div className="bw-table-scroll">
        <table>
          <thead><tr><th>Receipt</th><th>Date</th><th>Bill No.</th><th>Patient</th><th>Type</th><th>Mode</th><th>Collected By</th><th>Amount</th><th>Bill Status</th></tr></thead>
          <tbody>
            {report.transactions.length===0&&<tr><td colSpan={9} className="bw-empty">No payments collected yet.</td></tr>}
            {report.transactions.map(t=><tr key={t.receipt}><td>{t.receipt}</td><td>{t.date}</td><td>{t.bill}</td><td>{t.patient}</td><td>{t.type}</td><td>{t.mode}</td><td>{t.cashier}</td><td>{money(t.amount)}</td><td><Status value={t.status}/></td></tr>)}
          </tbody>
        </table>
      </div>
    </section>
  </div>
}

function DayEndPage({version,onCloseDay}:{version:number;onCloseDay:()=>void}){
  const [summary,setSummary]=useState<DayEndSummary|null>(null)
  const [error,setError]=useState('')
  useEffect(()=>{
    setError('');
    api.get<DayEndSummary>('/billing/reports/day-end').then(setSummary).catch(e=>setError(errorText(e,'Day-end summary could not be loaded.')));
  },[version])

  if(error)return <Alert type="error" showIcon message={error}/>
  if(!summary)return <Alert type="info" showIcon message="Loading day-end summary…"/>

  return <section className="bw-day-end">
    <div className="bw-report-metrics">
      <article><span>Gross Collections</span><strong>{money(summary.grossCollection)}</strong></article>
      <article><span>Refunds Paid</span><strong>{money(summary.refundsPaid)}</strong></article>
      <article><span>Net Collection</span><strong>{money(summary.netCollection)}</strong></article>
      <article><span>Total Receipts</span><strong>{summary.receiptCount}</strong></article>
    </div>
    <h2>Collection Reconciliation · {summary.date}</h2>
    <div className="bw-table-scroll">
      <table>
        <thead><tr><th>Metric</th><th>Calculated Amount</th></tr></thead>
        <tbody>
          <tr><td>Cash Collections</td><td>{money(summary.cashCollection)}</td></tr>
          <tr><td>Digital Collections</td><td>{money(summary.digitalCollection)}</td></tr>
          <tr><td>Total Collections Today</td><td>{money(summary.grossCollection)}</td></tr>
          <tr><td>Refunds Processed Today</td><td>{money(summary.refundsPaid)}</td></tr>
          <tr><td>Net Closing Balance</td><td>{money(summary.netCollection)}</td></tr>
        </tbody>
      </table>
    </div>
    {summary.closed&&<Alert type="success" showIcon style={{marginTop:16}} message={`Day closed by ${summary.closed.closedBy} at ${new Date(summary.closed.closedAt).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}`} description={summary.closed.remarks||undefined}/>}
    <div className="bw-day-actions">
      <AntButton icon={<FileDoneOutlined/>} onClick={()=>window.print()}>Print Report</AntButton>
      <AntButton type="primary" icon={<FileDoneOutlined/>} onClick={onCloseDay}>{summary.closed?'Re-close day':'Close day'}</AntButton>
    </div>
  </section>
}

/* ─────────────────────────────────────────────────────────────────────────────
   12. PAYMENT & REPORT ACTION MODALS (Fully Controlled Inputs)
───────────────────────────────────────────────────────────────────────────── */
function PaymentModal({bill,saving,onClose,onConfirm}:{
  bill:BillRecord;
  saving:boolean;
  onClose:()=>void;
  onConfirm:(data:{amount:number;mode:string;reference?:string;remarks?:string})=>void;
}){
  const due=Math.max(0,(bill.gross-bill.discount)-bill.paid);
  const [amount,setAmount]=useState<number|''>(due);
  const [mode,setMode]=useState('');
  const [reference,setReference]=useState('');
  const [remarks,setRemarks]=useState('');
  const value=Number(amount)||0;
  const needsReference=!!mode&&mode!=='Cash';

  return <div className="bw-overlay" role="presentation">
    <div className="bw-modal" role="dialog" aria-modal="true">
      <button className="bw-close" onClick={onClose} aria-label="Close"><X size={18}/></button>
      <div className="bw-modal-head"><h2>{due===0?'Bill Details':'Collect Payment'}</h2><Status value={bill.status}/></div>
      <section>
        <h3>Bill Summary</h3>
        <div className="bw-info">
          <span>Bill Number<b>{bill.id}</b></span>
          <span>Patient<b>{bill.patient}</b></span>
          <span>Net Payable<b>{money(bill.gross-bill.discount)}</b></span>
          <span>Already Paid<b>{money(bill.paid)}</b></span>
          <span>Outstanding Due<b>{money(due)}</b></span>
        </div>
      </section>
      {due>0&&<div className="bw-form-grid two">
        <Field label="Payment Mode" required>
          <Choice value={mode} placeholder="Select payment mode" options={['Cash','UPI','Card','Bank Transfer','Insurance']} onChange={setMode}/>
        </Field>
        <Field label="Payment Amount (₹)" required>
          <input type="number" min="1" max={due} value={amount} onChange={e=>setAmount(e.target.value===''?'':Number(e.target.value))}/>
        </Field>
        <Field className="wide" label="Transaction Reference" required={needsReference}>
          <input value={reference} onChange={e=>setReference(e.target.value)} placeholder="UPI Ref / Card Transaction ID / Cheque No."/>
        </Field>
        <Field className="wide" label="Remarks">
          <textarea value={remarks} onChange={e=>setRemarks(e.target.value)} placeholder="Optional collection remarks"/>
        </Field>
      </div>}
      {value>due&&<small className="bw-error">Cannot exceed the outstanding due of {money(due)}.</small>}
      <div className="bw-modal-actions">
        <button onClick={onClose}>{due===0?'Close':'Cancel'}</button>
        {due>0&&<button className="bw-primary" disabled={saving||value<=0||value>due||!mode||(needsReference&&!reference.trim())} onClick={()=>onConfirm({amount:value,mode,reference:reference.trim()||undefined,remarks:remarks.trim()||undefined})}>{saving?'Saving…':<>Confirm &amp; Generate Receipt</>}</button>}
      </div>
    </div>
  </div>
}

function ReportActionModal({kind,onClose,onConfirm}:{kind:Exclude<ReportDialog,null>;onClose:()=>void;onConfirm:(remarks:string)=>void}){
  const closing=kind==='close-day';
  const [checks,setChecks]=useState([false,false,false]);
  const [remarks,setRemarks]=useState('');
  const [date,setDate]=useState(()=>new Date().toISOString().slice(0,10));
  const [reportType,setReportType]=useState('');
  const [format,setFormat]=useState('');
  const checklist=['Cash balance verified against physical drawer','Digital transactions reconciled with gateway','All refund transactions reviewed'];
  const ready=closing?checks.every(Boolean):Boolean(date&&reportType&&format);

  return <div className="bw-overlay" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}>
    <div className="bw-modal bw-report-modal" role="dialog" aria-modal="true">
      <AntButton className="bw-close" type="text" icon={<X size={16}/>} onClick={onClose} aria-label="Close"/>
      <h2>{closing?'Day-End Closure Confirmation':'Generate Collection Report'}</h2>
      {closing?<div className="bw-closure-checks">
        {checklist.map((label,index)=><Checkbox key={label} checked={checks[index]} onChange={e=>setChecks(all=>all.map((v,i)=>i===index?e.target.checked:v))}>{label}</Checkbox>)}
        <Field label="Closure Remarks">
          <textarea value={remarks} onChange={e=>setRemarks(e.target.value)} placeholder="Optional remarks (cash variance, notes for accounts)"/>
        </Field>
      </div>:<div className="bw-generate-fields">
        <Field label="Report Date" required>
          <input type="date" value={date} onChange={e=>setDate(e.target.value)}/>
        </Field>
        <div className="bw-form-grid two">
          <Field label="Report Type" required>
            <Choice value={reportType} placeholder="Select report type" options={['Daily Collection','Payment Mode Summary','Billing Type Summary']} onChange={setReportType}/>
          </Field>
          <Field label="Export Format" required>
            <Choice value={format} placeholder="Select format" options={['PDF']} onChange={setFormat}/>
          </Field>
        </div>
      </div>}
      <div className="bw-decision-actions">
        <AntButton onClick={onClose}>Cancel</AntButton>
        <AntButton type="primary" icon={closing?<FileDoneOutlined/>:<ProfileOutlined/>} disabled={!ready} onClick={()=>onConfirm(remarks.trim())}>{closing?'Confirm Closure':'Generate'}</AntButton>
      </div>
    </div>
  </div>
}
