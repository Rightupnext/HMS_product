import fs from 'node:fs';
const root='web/src/features/';
for(const file of ['op-queue/QueueSuite.tsx','packaging-pricing/PricingWorkspace.tsx']){
 const p=root+file;let s=fs.readFileSync(p,'utf8');
 if(file.startsWith('op-'))s=s.replace(/<Card hoverable onClick=\{\(\)=>setFilters\(\{\.\.\.filters,status:m.status\}\)\} className=\{'q-metric '\+m.tone\}>[\s\S]*?<\/Card>/,'<MetricCard value={m.value} label={m.label} icon={m.icon} description={m.sub} onClick={()=>setFilters({...filters,status:m.status})}/>');
 else s=s.replace(/<button key=\{category.id\} className="pp-category-card"[\s\S]*?<\/button>/,'<MetricCard key={category.id} label={category.name} value={store.prices.filter(p=>p.category===category.id).length} description={category.description} icon={icons[category.id]} onClick={()=>navigate({section:\'prices\',category:category.id})}/>');
 fs.writeFileSync(p,"import MetricCard from '../../shared/ui/MetricCard';\n"+s);
}
for(const file of fs.readdirSync(root+'pharmacy').filter(f=>f.endsWith('.tsx')&&f!=='ui.tsx')){
 const p=root+'pharmacy/'+file;const s=fs.readFileSync(p,'utf8');const next=s.replace(/<Card><span>([^<]+)<\/span><strong>\{([^]*?)\}<\/strong><\/Card>/g,'<MetricCard label="$1" value={$2}/>');
 if(next!==s)fs.writeFileSync(p,"import MetricCard from '../../shared/ui/MetricCard';\n"+next);
}
