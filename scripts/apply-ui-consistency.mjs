import fs from 'node:fs';
import path from 'node:path';

const root=path.resolve('web/src');
function edit(rel,fn){const p=path.join(root,rel);const old=fs.readFileSync(p,'utf8');const next=fn(old);if(next===old)throw Error(`No change in ${rel}`);fs.writeFileSync(p,next);}
function replaceOnce(s,from,to){if(!s.includes(from))throw Error(`Missing pattern: ${from.slice(0,90)}`);return s.replace(from,to)}

edit('main.tsx',s=>replaceOnce(s,"{key:'settings-group',label:'Settings',icon:<Settings size={18}/>,children:[{key:'preferences',label:'Workspace Preferences',icon:<Settings size={15}/>},{key:'profile-settings',label:'Edit Profile',icon:<UserOutlined aria-hidden=\"true\"/>},{key:'password-reset',label:'Reset Password',icon:<LockOutlined aria-hidden=\"true\"/>}]},{key:'logout',label:'Logout',icon:<LogoutOutlined aria-hidden=\"true\"/>}",''));

edit('features/nursing/NurseWorkspace.tsx',s=>{
 s=replaceOnce(s,"Table,Tabs,Tag} from 'antd'","Table,Tag,Dropdown} from 'antd'");
 s=replaceOnce(s,"MenuOutlined,CloseOutlined,DashboardOutlined,HeartOutlined,TeamOutlined,LogoutOutlined,ReloadOutlined,PlusOutlined","MenuOutlined,CloseOutlined,DashboardOutlined,TeamOutlined,LogoutOutlined,ReloadOutlined,PlusOutlined,FileTextOutlined,MedicineBoxOutlined,AuditOutlined,CalendarOutlined,ProfileOutlined,LockOutlined,DownOutlined,SettingOutlined");
 s=replaceOnce(s,"const[menuOpen,setMenuOpen]=useState(false);","const[menuOpen,setMenuOpen]=useState(false),[moduleNav,setModuleNav]=useState<{target:string;serial:number}>({target:'',serial:0});");
 s=replaceOnce(s," const detailTabs=['profile','medical','visits','documents'].includes(view)&&<Tabs activeKey={view} onChange={v=>navigate(v as View)} items={[['profile','Overview'],['medical','Medical History'],['visits','Patient Visit History'],['documents','Patient Documents']].map(([key,label])=>({key,label}))}/>;"," const detailTabs=null;");
 const start=s.indexOf("{([['dashboard','Nurse Dashboard'");const end=s.indexOf('</footer>',start)+9;
 if(start<0||end<9)throw Error('Nurse sidebar not found');
 const sidebar=`{([['dashboard','Nurse Dashboard',<DashboardOutlined/>],['patients','Patient Management',<TeamOutlined/>],['assessments','Nursing Assessment & Vitals',<AuditOutlined/>],['orders','Doctor Orders & Clinical Tasks',<FileTextOutlined/>],['medications','Medication Administration',<MedicineBoxOutlined/>],['notes','Nursing Notes & Care',<ProfileOutlined/>],['nurse-ward','Inpatient & Ward Management',<MedicineBoxOutlined/>],['handover','Shift & Handover',<CalendarOutlined/>]] as const).map(([key,label,icon])=>{const children:Record<string,[string,string][]>={patients:[['patients','Assigned Patients'],['profile','Patient Profile'],['medical','Medical History'],['visits','Visit History'],['documents','Patient Documents']],assessments:[['assessments','Assessment List'],['new-assessment','New Assessment'],['history','Vitals History'],['chart','Observation Chart']],orders:[['list','Doctor Orders'],['existing','Investigation Requests']],medications:[['schedule','Schedule'],['mar','Administration Record'],['missed','Missed / Delayed'],['history','Medication History'],['alerts','Medication Alerts']],notes:[['notes','Nursing Notes'],['plans','Care Plans'],['progress','Patient Progress']], 'nurse-ward':[['list','Assigned IP List'],['beds','Ward / Bed Assignment'],['transfer','Patient Transfer'],['discharge','Discharge']],handover:[['overview','Shift Overview'],['worklist','Handover Worklist'],['schedule','Shift Schedule'],['history','Handover History'],['shifthistory','Shift History']]};const selected=view===key||(key==='patients'&&['profile','medical','visits','documents'].includes(view))||(key==='assessments'&&['new-assessment','assessment','vitals','edit-vitals','history','chart'].includes(view));return <div className="nurse-nav-group" key={key}><Button aria-label={label} icon={icon} type={selected?'primary':'text'} onClick={()=>{if(key==='dashboard'||key==='patients'||key==='assessments')navigate(key,resetFilters);else{setModuleNav({target:children[key]?.[0]?.[0]??'',serial:Date.now()});navigate(key)}}}>{label}</Button>{selected&&children[key]&&<div className="nurse-submenu">{children[key].map(([sub,label])=><Button key={sub} type="text" className={(key==='patients'||key==='assessments'?view===sub:moduleNav.target===sub)?'sub-active':''} onClick={()=>{if(key==='patients'||key==='assessments')navigate(sub as View);else{setModuleNav({target:sub,serial:Date.now()});if(view!==key)navigate(key)}}}>{label}</Button>)}</div>}</div>})}`;
 s=s.slice(0,start)+sidebar+s.slice(end);
 s=replaceOnce(s,"<span>{profile.name??user.name}</span>",`<Dropdown trigger={['click']} menu={{items:[{key:'account',label:'Profile',icon:<ProfileOutlined/>},{key:'settings',label:'Change password',icon:<LockOutlined/>},{type:'divider' as const},{key:'logout',label:'Logout',icon:<LogoutOutlined/>}],onClick:({key})=>{if(key==='logout'){if(dirty)Modal.confirm({title:'Discard entries and sign out?',okText:'Sign out',onOk:async()=>{setDirty(false);await onLogout()}});else void onLogout()}else navigate(key as View)}}}><Button className="nurse-account-menu" aria-label="Open profile menu">{profile.name??user.name}<DownOutlined/></Button></Dropdown>`);
 s=replaceOnce(s,"<NotesCare patients={workspace.patients} user={user} onDirty={setDirty}/>","<NotesCare patients={workspace.patients} user={user} onDirty={setDirty} navTarget={moduleNav}/>");
 s=replaceOnce(s,"<WardManagement user={user} onDirty={setDirty}","<WardManagement user={user} onDirty={setDirty} navTarget={moduleNav}");
 s=replaceOnce(s,"<ShiftHandover patients={workspace.patients} records={workspace.records} user={user} onDirty={setDirty}","<ShiftHandover patients={workspace.patients} records={workspace.records} user={user} onDirty={setDirty} navTarget={moduleNav}");
 s=replaceOnce(s,"<MedicationAdministration patients={workspace.patients} name={profile.name??user.name} onDirty={setDirty}/>","<MedicationAdministration patients={workspace.patients} name={profile.name??user.name} onDirty={setDirty} navTarget={moduleNav}/>");
 s=replaceOnce(s,"<OrdersTasks patients={workspace.patients} name={profile.name??user.name} onPatient={p=>open(p)} onDirty={setDirty}/>","<OrdersTasks patients={workspace.patients} name={profile.name??user.name} onPatient={p=>open(p)} onDirty={setDirty} navTarget={moduleNav}/>");
 return s;
});

for(const [file,signature,guard] of [
 ['WardManagement.tsx','{user,onDirty,onNavigate}','list'],
 ['MedicationAdministration.tsx','{patients,name,onDirty}','schedule'],
 ['NotesCare.tsx','{patients,user,onDirty}','notes'],
 ['ShiftHandover.tsx','{user,patients,records,onDirty,onNavigate}','overview'],
 ['OrdersTasks.tsx','{patients,name,onPatient,onDirty}','list']]){
 edit('features/nursing/'+file,s=>{
  s=replaceOnce(s,signature+':{',signature.replace('}',',navTarget}')+':{navTarget?:{target:string;serial:number};');
  const marker=' function go(';
  const begin=s.indexOf(marker),after=s.indexOf('\n',begin);
  if(begin<0||after<0)throw Error(`go missing in ${file}`);
  const effect=`\n useEffect(()=>{if(navTarget?.target)go(navTarget.target as View)},[navTarget?.serial]);`;
  s=s.slice(0,after)+effect+s.slice(after);
  return s;
 });
}

edit('features/nursing/nursing.css',s=>s+`\n/* One navigation location across nursing screens. */\n.nurse-side{height:100vh;position:sticky;top:0;overflow-y:auto;gap:4px}.nurse-side .nurse-nav-group{min-width:0}.nurse-nav-group>.ant-btn{width:100%;font-size:13px;line-height:1.35;padding:8px 12px}.nurse-submenu{display:grid;gap:2px;padding:4px 0 8px 30px}.nurse-submenu .ant-btn{width:100%;font-size:12px;min-height:32px;padding:5px 8px;color:#685c70}.nurse-submenu .sub-active{background:#f3eaf6;color:#6d2e7b;font-weight:600}.nurse-shell .ant-tabs{display:none}.nurse-account-menu{display:inline-flex;align-items:center;gap:10px;white-space:nowrap}.nurse-shell .ant-btn:hover{color:#6d2e7b;border-color:#b98ac5;background:#f8f0fa}.nurse-shell .ant-btn-primary:hover{color:white;background:#844194}.nurse-field{font-size:13px}.nurse-field input,.nurse-field textarea,.nurse-field select{min-height:40px;font-size:14px}.nurse-field input[type=date],.nurse-field input[type=time],.nurse-field input[type=datetime-local]{color-scheme:light;background:#fff}.nurse-main,.nurse-main>*{min-width:0}.nurse-shell .ant-table-wrapper{max-width:100%}@media(max-width:640px){.nurse-side{position:fixed;top:0;bottom:0;left:0;width:min(300px,88vw);height:100dvh;z-index:1001;display:none;flex-direction:column;flex-wrap:nowrap;overflow-y:auto}.nurse-side.nav-open{display:flex}.nurse-nav-overlay{position:fixed;inset:0;background:#1e12267a;z-index:1000;border:0}.nurse-top{flex-wrap:wrap}.nurse-top .ant-input-search{order:5}.nurse-account-menu{margin-left:auto}}\n`);
