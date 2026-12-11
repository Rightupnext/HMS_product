import fs from 'node:fs';
const p='web/src/features/super-admin/SuperAdminWorkspace.tsx';let s=fs.readFileSync(p,'utf8');
s=s.replace('label={f.name} rules=','label={editor?.kind===\'users\'?({Name:\'Full Name\',Email:\'Email Address\',Role:\'Assign Role\',Status:\'Account Status\'} as Record<string,string>)[f.name]??f.name:f.name} rules=');
s=s.replace("{name:'Department',required:true}","{name:'Department',options:list('departments').filter(r=>r.data.Status==='Active').map(r=>String(r.data.Name)),required:true}");
s=s.replace('<Input maxLength={1000}/>','<Input maxLength={1000} placeholder={\'Enter \'+f.name.toLowerCase()}/>');
s=s.replace('</div>{editor?.kind===\'roles\'&&','</div>{editor?.kind===\'users\'&&<Card size="small" title="Access Configuration"><p>The selected role determines workspace access. Configure detailed permissions in Roles &amp; Permissions.</p><p>Share temporary credentials through your approved secure channel. Passwords are never included in account exports.</p></Card>}{editor?.kind===\'roles\'&&');
s=s.replace("{editor?.kind==='roles'?'Role':'Changes'}","{editor?.kind==='roles'?'Role':editor?.kind==='users'?'User':'Changes'}");
fs.writeFileSync(p,s);
