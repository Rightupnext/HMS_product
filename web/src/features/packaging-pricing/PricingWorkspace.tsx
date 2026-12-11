import {TopbarGreeting} from '../../shared/ui/ShellChrome';
import MetricCard from '../../shared/ui/MetricCard';
import { useEffect, useState } from 'react';
import { Alert, App, AutoComplete, Avatar, Button, ConfigProvider, Dropdown, Input, Spin } from 'antd';
import { AppstoreOutlined, ArrowRightOutlined, DashboardOutlined, DollarOutlined, ExperimentOutlined, HeartOutlined, HomeOutlined, LogoutOutlined, MedicineBoxOutlined, PercentageOutlined, PlusOutlined, RightOutlined, SafetyCertificateOutlined, ScissorOutlined, SearchOutlined } from '@ant-design/icons';
import LiveClock from '../../shared/ui/LiveClock';
import { categories, categoryName, CategoryId, DiscountRule, HealthPackage, money, PriceRecord, PricingStore, saveDiscount, savePackage, savePrice } from './pricingData';
import { PriceDetails, PriceEditor, PriceList } from './PricingManagement';
import { PackageDetails, PackageEditor, PackageList } from './HealthPackages';
import DiscountRules from './DiscountRules';
import { dateLabel, PricingSection, PricingStatus, PricingTable, SampleNote, validityLabel } from './PricingUI';
import '../laboratory/diagnostics-styles.css';
import './pricing-styles.css';
import { loadPricingCatalog, persistPrice, persistPackage, persistDiscount, previewServerPackage } from './pricingApi';
import { PricingModeContext } from './PricingUI';
import {serverMode} from '../../shared/api/dataSource';
import {readPricingDemo,writePricingDemo} from './pricingDemoData';

type Section = 'dashboard'|'prices'|'packages'|'discounts';
type Nav = {section:Section;category?:CategoryId;mode?:'list'|'create'|'details'|'edit';id?:string};
const navItems = [
  {section:'dashboard' as const,label:'Pricing Dashboard',icon:<DashboardOutlined/>},
  {section:'prices' as const,label:'Pricing Management',icon:<DollarOutlined/>},
  {section:'packages' as const,label:'Health Packages',icon:<AppstoreOutlined/>},
  {section:'discounts' as const,label:'Discount Rules',icon:<PercentageOutlined/>},
];
function readNav():Nav {
  try {
    const [prefix,section,a,b,c]=location.hash.slice(1).split('/').map(decodeURIComponent);
    if(prefix!=='pricing')return {section:'dashboard'};
    if(section==='prices')return {section,category:categories.some(item=>item.id===a)?a as CategoryId:'consultation',mode:b==='new'?'create':b?c==='edit'?'edit':'details':'list',id:b&&b!=='new'?b:undefined};
    if(section==='packages')return {section,mode:a==='new'?'create':a?b==='edit'?'edit':'details':'list',id:a&&a!=='new'?a:undefined};
    if(section==='discounts')return {section,mode:a?'details':'list',id:a};
  }catch{/* Invalid hashes open the pricing dashboard. */}
  return {section:'dashboard'};
}
function navHash(nav:Nav){
  const base=`pricing/${nav.section}`;
  if(nav.section==='prices')return `${base}/${nav.category??'consultation'}${nav.mode==='create'?'/new':nav.id?'/'+encodeURIComponent(nav.id)+(nav.mode==='edit'?'/edit':''):''}`;
  if(nav.section==='packages')return `${base}${nav.mode==='create'?'/new':nav.id?'/'+encodeURIComponent(nav.id)+(nav.mode==='edit'?'/edit':''):''}`;
  return base+(nav.id?'/'+encodeURIComponent(nav.id):'');
}
export default function PricingWorkspace({userName='Pricing Staff',onLogout}:{userName?:string;onLogout?:()=>void}){
  const {message,modal}=App.useApp();
  const [store,setStore]=useState<PricingStore>(()=>serverMode?{version:1,prices:[],packages:[],discounts:[]}:readPricingDemo()),[nav,setNav]=useState<Nav>(readNav);
  const [dirty,setDirty]=useState(false),[preview,setPreview]=useState(false),[query,setQuery]=useState('');
  const [loading,setLoading]=useState(serverMode),[saving,setSaving]=useState(false),[loadError,setLoadError]=useState('');
  useEffect(()=>{if(!serverMode)return;let live=true;loadPricingCatalog().then(catalog=>{if(live)setStore(catalog);}).catch(error=>{if(live)setLoadError(error.message);}).finally(()=>{if(live)setLoading(false);});return()=>{live=false;};},[]);
  useEffect(()=>{if(!serverMode)writePricingDemo(store);},[store]);
  useEffect(()=>{const change=()=>setNav(readNav());window.addEventListener('hashchange',change);return()=>window.removeEventListener('hashchange',change);},[]);
  useEffect(()=>{const unload=(event:BeforeUnloadEvent)=>{if(dirty){event.preventDefault();event.returnValue='';}};window.addEventListener('beforeunload',unload);return()=>window.removeEventListener('beforeunload',unload);},[dirty]);
  function navigate(next:Nav,force=false){
    const go=()=>{setDirty(false);setPreview(false);setQuery('');setNav(next);location.hash=navHash(next);window.scrollTo({top:0});};
    if(dirty&&!force)modal.confirm({title:'Discard unsaved changes?',content:'Your current price or package changes have not been saved.',okText:'Discard changes',cancelText:'Keep editing',onOk:go});else go();
  }
  function signOut(){if(saving)return;if(dirty)modal.confirm({title:'Discard unsaved changes and sign out?',okText:'Sign out',onOk:onLogout});else onLogout?.();}
  async function submitPrice(record:PriceRecord){if(saving)return;try{
    const local=savePrice(store,record);setSaving(true);const saved=serverMode?await persistPrice(record,store.prices.some(p=>p.id===record.id)):record;setStore(serverMode?previous=>({...previous,prices:previous.prices.some(p=>p.id===saved.id)?previous.prices.map(p=>p.id===saved.id?saved:p):[saved,...previous.prices]}):local);
    message.success('Price saved.');navigate({section:'prices',category:saved.category,mode:'details',id:saved.id},true);
  }catch(e){message.error((e as Error).message);}finally{setSaving(false);}}
  async function submitPackage(record:HealthPackage){if(saving)return;try{
    const local=savePackage(store,record);setSaving(true);let savedId=record.id;if(serverMode){const response=await persistPackage(record,store.packages.some(p=>p.id===record.id));savedId=response.id;setStore(previous=>({...previous,prices:previous.prices.map(p=>response.services.find(service=>service.id===p.id)??p),packages:previous.packages.some(p=>p.id===response.id)?previous.packages.map(p=>p.id===response.id?response:p):[response,...previous.packages]}));}else setStore(local);
    message.success('Package saved.');navigate({section:'packages',mode:'details',id:savedId},true);
  }catch(e){message.error((e as Error).message);}finally{setSaving(false);}}
  async function submitDiscount(record:DiscountRule){if(saving)return false;try{
    const local=saveDiscount(store,record);setSaving(true);const saved=serverMode?await persistDiscount(record,store.discounts.some(rule=>rule.id===record.id)):record;setStore(serverMode?previous=>({...previous,discounts:previous.discounts.some(rule=>rule.id===saved.id)?previous.discounts.map(rule=>rule.id===saved.id?saved:rule):[saved,...previous.discounts]}):local);
    message.success('Discount rule saved.');return true;
  }catch(e){message.error((e as Error).message);return false;}finally{setSaving(false);}}
  async function validatePackagePreview(record:HealthPackage){if(!serverMode)return;setSaving(true);try{const result=await previewServerPackage(record);setStore(previous=>({...previous,prices:previous.prices.map(p=>result.services.find(service=>service.id===p.id)??p)}));}finally{setSaving(false);}}
  async function refreshCatalog(){const reload=async()=>{setDirty(false);setLoading(true);setLoadError('');try{setStore(serverMode?await loadPricingCatalog():readPricingDemo());}catch(e){setLoadError((e as Error).message);}finally{setLoading(false);}};if(dirty)modal.confirm({title:'Discard changes and refresh the catalog?',okText:'Refresh catalog',onOk:reload});else await reload();}
  const category=nav.category??'consultation',price=store.prices.find(p=>p.id===nav.id),pack=store.packages.find(p=>p.id===nav.id);
  const editing=nav.mode==='edit'||nav.mode==='create';
  let title='Packages & Pricing',description='Manage hospital pricing, health packages and discount rules.';
  if(nav.section==='prices'){title=editing?`${nav.mode==='edit'?'Edit':'Add'} ${categoryName(category)}`:nav.mode==='details'?'Price Details':categoryName(category);description='Manage and update pricing records.';}
  if(nav.section==='packages'){title=preview?'Package Preview':nav.mode==='create'?'Create Package':nav.mode==='edit'?'Edit Package':nav.mode==='details'?'Package Details':'Health Packages';description=preview?'Review the services, package price and validity before saving.':editing?'Build a package using existing priced services.':'Manage packages built from existing priced services.';}
  if(nav.section==='discounts'){title='Discount Rules';description='Configure category-based discount rules and validity.';}
  const searchOptions=[
    ...store.prices.map(p=>({key:`price:${p.id}`,text:`${p.name} ${p.code}`,label:`${p.name} · ${money(p.amountPaise)}`,nav:{section:'prices',category:p.category,mode:'details',id:p.id} as Nav})),
    ...store.packages.map(p=>({key:`package:${p.id}`,text:`${p.name} ${p.code}`,label:`${p.name} · Health package`,nav:{section:'packages',mode:'details',id:p.id} as Nav})),
    ...store.discounts.map(r=>({key:`rule:${r.id}`,text:`${r.name} ${r.code}`,label:`${r.name} · ${r.percentage}% discount`,nav:{section:'discounts',mode:'details',id:r.id} as Nav})),
  ].filter(option=>query.trim()&&option.text.toLowerCase().includes(query.toLowerCase())).slice(0,8);
  function body(){
    if(loading)return <div className="pp-loading"><Spin/><p>Loading the pricing catalog…</p></div>;
    if(loadError)return <Alert type="error" showIcon title="Pricing catalog unavailable" description={loadError} action={<Button onClick={refreshCatalog}>Retry</Button>}/>;
    if(nav.section==='prices'){
      if(nav.id&&!price)return <Alert type="warning" showIcon title="Price record not found" action={<Button onClick={()=>navigate({section:'prices',category})}>Back to prices</Button>}/>;
      if(editing)return <PriceEditor key={`${nav.mode}-${nav.id??category}`} record={price} prices={store.prices} category={category} onSave={submitPrice} onCancel={()=>navigate({section:'prices',category})} onDirty={setDirty}/>;
      if(price)return <PriceDetails record={price} onBack={()=>navigate({section:'prices',category:price.category})} onEdit={()=>navigate({section:'prices',category:price.category,mode:'edit',id:price.id})}/>;
      return <PriceList prices={store.prices} category={category} onCategory={id=>navigate({section:'prices',category:id})} onAdd={()=>navigate({section:'prices',category,mode:'create'})} onDetails={id=>navigate({section:'prices',category,mode:'details',id})} onEdit={id=>navigate({section:'prices',category,mode:'edit',id})}/>;
    }
    if(nav.section==='packages'){
      if(nav.id&&!pack)return <Alert type="warning" showIcon title="Package not found" action={<Button onClick={()=>navigate({section:'packages'})}>Back to packages</Button>}/>;
      if(editing)return <PackageEditor key={`${nav.mode}-${nav.id??'new'}`} record={pack} prices={store.prices} packages={store.packages} onSave={submitPackage} onCancel={()=>navigate({section:'packages'})} onDirty={setDirty} onPreviewChange={setPreview} onValidatePreview={validatePackagePreview}/>;
      if(pack)return <PackageDetails record={pack} prices={store.prices} onBack={()=>navigate({section:'packages'})} onEdit={()=>navigate({section:'packages',mode:'edit',id:pack.id})}/>;
      return <PackageList packages={store.packages} onCreate={()=>navigate({section:'packages',mode:'create'})} onDetails={id=>navigate({section:'packages',mode:'details',id})} onEdit={id=>navigate({section:'packages',mode:'edit',id})}/>;
    }
    if(nav.section==='discounts')return <DiscountRules key={nav.id??'rules'} rules={store.discounts} initialRuleId={nav.id} onSave={submitDiscount} onCloseDetails={()=>navigate({section:'discounts'})}/>;
    return <PricingDashboard store={store} navigate={navigate}/>;
  }
  return <PricingModeContext.Provider value={{demo:!serverMode}}><ConfigProvider componentDisabled={saving} theme={{token:{colorPrimary:'#1a6fb5',colorPrimaryHover:'#0f5a96',colorText:'#1c2b3a',colorTextSecondary:'#758490',colorBorder:'#dae3eb',colorBgContainer:'#fff',colorBgContainerDisabled:'#f4f8fb',borderRadius:5,controlHeight:38,fontSize:12,fontFamily:"'Poppins','Segoe UI',Arial,sans-serif"},components:{Table:{headerBg:'#e3ecf3',headerColor:'#3b4a5a',rowHoverBg:'#f3f7fa'}}}}>
    <div className="dc-shell pp-shell"><aside className="dc-sidebar"><div className="dc-sidebar-brand"><span className="hms-brand" aria-label="HMS"><span className="hms-brand-mark">+</span><span className="hms-brand-text">HMS<small>Hospital Management</small></span></span></div><div className="dc-sidebar-label">Packages &amp; Pricing</div><nav className="dc-navigation" aria-label="Pricing navigation">{navItems.map(item=><button key={item.section} className={`dc-nav-item${nav.section===item.section?' active':''}`} aria-current={nav.section===item.section?'page':undefined} disabled={saving} onClick={()=>navigate({section:item.section})}>{item.icon}{item.label}</button>)}</nav><div className="dc-sidebar-bottom"><Avatar className="dc-user-avatar">{userName[0]}</Avatar><div><strong>{userName}</strong><span>Packages &amp; Pricing</span></div></div></aside>
      <div className="dc-main"><header className="dc-topbar pp-topbar"><TopbarGreeting title="Packages & Pricing"/><AutoComplete className="pp-global-search" value={query} onChange={setQuery} options={searchOptions.map(option=>({value:option.key,label:option.label}))} notFoundContent={query?'No matching prices, packages or rules.':undefined} onSelect={key=>{const target=searchOptions.find(option=>option.key===key);if(target)navigate(target.nav);}}><Input prefix={<SearchOutlined/>} aria-label="Search prices packages or rules" placeholder="Search prices, packages or rules" allowClear onPressEnter={()=>{if(searchOptions[0])navigate(searchOptions[0].nav);else if(query)message.info('No matching records.');}}/></AutoComplete><div className="dc-topbar-right"><LiveClock/><Dropdown trigger={['click']} placement="bottomRight" menu={{items:[{key:'profile',label:'Profile',onClick:()=>modal.info({title:'Pricing profile',content:<div><p>{userName}</p><p>Packages &amp; Pricing workspace</p></div>})},...(onLogout?[{key:'logout',label:'Sign out',icon:<LogoutOutlined/>,onClick:signOut}]:[])]}}><Button type="text" className="dc-account" aria-label="Open pricing profile menu"><Avatar className="dc-user-avatar">{userName[0]}</Avatar><span>{userName}</span></Button></Dropdown></div></header>
        <main className="dc-content pp-content"><div className="pp-page-crumbs"><button onClick={()=>navigate({section:'dashboard'})}>Home</button><span>/</span><button onClick={()=>navigate({section:nav.section,category})}>Packages &amp; Pricing</button>{nav.section!=='dashboard'&&<><span>/</span><span>{navItems.find(n=>n.section===nav.section)?.label}</span></>}{nav.section==='prices'&&<><span>/</span><span>{categoryName(category)}</span></>}</div><div className="dc-page-head pp-page-head"><div><span className="dc-eyebrow">Packages &amp; Pricing Workspace</span><h1>{title}</h1><p>{description}</p></div><div className="pp-heading-actions">{nav.section==='dashboard'?<><Button icon={<PlusOutlined/>} onClick={()=>navigate({section:'packages',mode:'create'})}>Create Package</Button><Button type="primary" icon={<PlusOutlined/>} onClick={()=>navigate({section:'prices',category:'consultation',mode:'create'})}>Add New Price</Button></>:<span className="dc-preview-pill">{serverMode?'Connected to hospital database':'Illustrative preview data'}</span>}</div></div><Spin spinning={saving} delay={120}>{body()}</Spin>{!loading&&!loadError&&<Button className="pp-refresh" type="link" onClick={refreshCatalog}>Refresh catalog</Button>}</main>
      </div>
    </div>
  </ConfigProvider></PricingModeContext.Provider>;
}
function PricingDashboard({store,navigate}:{store:PricingStore;navigate:(nav:Nav)=>void}){
  const icons={consultation:<HeartOutlined/>,investigation:<ExperimentOutlined/>,surgery:<ScissorOutlined/>,room:<HomeOutlined/>,procedure:<SafetyCertificateOutlined/>,medicine:<MedicineBoxOutlined/>};
  return <><section className="pp-categories"><h2>Pricing Categories</h2><div className="pp-category-grid">{categories.map(category=><MetricCard key={category.id} label={category.name} value={store.prices.filter(p=>p.category===category.id).length} description={category.description} icon={icons[category.id]} onClick={()=>navigate({section:'prices',category:category.id})}/>)}</div></section>
    <PricingSection title="Recently Updated Prices"><PricingTable<PriceRecord> dataSource={store.prices.slice().sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).slice(0,2)} pagination={false} scroll={{x:720}} columns={[
      {title:'Item Name',dataIndex:'name',width:260},{title:'Category',dataIndex:'category',render:categoryName},{title:'Price',dataIndex:'amountPaise',render:money},{title:'Last Updated',dataIndex:'updatedAt',render:dateLabel},{title:'Actions',key:'actions',render:(_,r)=><button className="dc-text-link" onClick={()=>navigate({section:'prices',category:r.category,mode:'edit',id:r.id})}>Edit</button>},
    ]}/></PricingSection>
    <PricingSection title="Health Packages"><PricingTable<HealthPackage> dataSource={store.packages.slice(0,3)} pagination={false} scroll={{x:760}} columns={[
      {title:'Package Name',dataIndex:'name',width:260},{title:'Package Price',dataIndex:'pricePaise',render:money},{title:'Validity',key:'validity',render:(_,r)=>validityLabel(r.validFrom,r.validTo)},{title:'Status',dataIndex:'status',render:v=><PricingStatus status={v}/>},{title:'Actions',key:'actions',render:(_,r)=><button className="dc-text-link" onClick={()=>navigate({section:'packages',mode:'details',id:r.id})}>View Details</button>},
    ]}/></PricingSection>
    <PricingSection title="Discount Rules"><PricingTable<DiscountRule> dataSource={store.discounts} pagination={false} scroll={{x:760}} columns={[
      {title:'Rule Name',dataIndex:'name',width:240},{title:'Applicable Category',dataIndex:'category',render:categoryName},{title:'Discount',dataIndex:'percentage',render:v=>`${v}%`},{title:'Validity',key:'validity',render:(_,r)=>validityLabel(r.validFrom,r.validTo)},{title:'Status',dataIndex:'status',render:v=><PricingStatus status={v}/>},{title:'Actions',key:'actions',render:(_,r)=><button className="dc-text-link" onClick={()=>navigate({section:'discounts',mode:'details',id:r.id})}>View Details</button>},
    ]}/></PricingSection><SampleNote/>
  </>;
}
