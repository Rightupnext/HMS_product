import fs from 'node:fs';
const base='web/src/features/';
function edit(file,fn){const p=base+file;const before=fs.readFileSync(p,'utf8');let after=fn(before);if(after===before)throw Error('No replacement: '+file);after="import MetricCard from '../../shared/ui/MetricCard';\n"+after;fs.writeFileSync(p,after)}
edit('dashboard/Dashboard.tsx',s=>s.replace(/<section className="fo-stat" key=\{s.label\}>[\s\S]*?<\/section>/,'<MetricCard key={s.label} value={s.value} label={s.label} description="Today’s workspace activity" onClick={()=>onNavigate(s.target)}/>'));
edit('central-store/StoreDashboard.tsx',s=>s.replace(/<section className="fo-stat" key=\{st.label\}>[\s\S]*?<\/section>/,'<MetricCard key={st.label} value={st.value} label={st.label} description="Inventory and procurement overview" onClick={st.target}/>'));
edit('pharmacy/ui.tsx',s=>s.replace('<Card key={label}><span>{label}</span><strong>{value}</strong></Card>','<MetricCard key={label} label={label} value={value}/>'));
for(const file of ['nursing/NurseWorkspace.tsx','nursing/ShiftHandover.tsx','nursing/MedicationAdministration.tsx'])edit(file,s=>s.replace(/<Card key=\{label\}><strong>\{(n|count)\}<\/strong><span>\{label\}<\/span><\/Card>/g,'<MetricCard key={label} label={String(label)} value={$1}/>'));
edit('ot/OTWorkspace.tsx',s=>s.replace(/<div className="ot-metric" key=\{label\}>.*?<\/div>;/,'<MetricCard key={label} label={label} value={value} icon={icon}/>;'));
edit('laboratory/DiagnosticsUI.tsx',s=>s.replace(/<article className=\{six \? 'dc-stat' : 'dc-sum-card'\} key=\{item.label\}>[\s\S]*?<\/article>/,'<MetricCard key={item.label} label={item.label} value={item.value} description={item.sub}/>'));
edit('billing-workstation/BillingWorkstation.tsx',s=>s.replace(/(<div className="bw-dashboard-metrics six">)([\s\S]*?)(<\/div>)/,(all,start,body,end)=>start+body.replace(/<article><span>(.*?)<\/span><strong>\{(.*?)\}<\/strong><small>(.*?)<\/small><\/article>/g,'<MetricCard label="$1" value={$2} description="$3"/>')+end));
console.log('Unified dashboard metric cards across seven workspace components and two nursing submodules.');
