import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const storage=new Map();const sessionStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
const location={pathname:'/',search:''};const history={replaceState:(_a,_b,p)=>{location.pathname=p}};
const scopes=new Map();let active,index,effects;
function render(Component,props={},key=Component.name){active=scopes.get(key)??[];scopes.set(key,active);index=0;effects=[];const result=Component(props);for(const run of effects)run();return result}
const React={createElement:(type,props,...children)=>({type,props:{...props,children}}),Fragment:'fragment',useState:init=>{const slots=active,i=index++;if(!(i in slots))slots[i]=typeof init==='function'?init():init;return [slots[i],v=>{slots[i]=typeof v==='function'?v(slots[i]):v}]},useEffect:(fn,deps)=>{const slots=active,i=index++;if(!slots[i]||deps?.some((v,n)=>v!==slots[i].deps[n])){slots[i]={deps};effects.push(fn)}}};
const antd={Alert:'Alert',Button:'Button',Card:'Card',Form:'Form',Input:'Input',Spin:'Spin'};antd.Form=Object.assign(()=>null,{Item:'Form.Item'});antd.Input=Object.assign(()=>null,{Password:'Input.Password'});
function load(file,deps){let src=fs.readFileSync(new URL('../src/features/auth/'+file,import.meta.url),'utf8').replace(/import '\.\/demo-access.css';/,'');const compiled=ts.transpileModule(src,{compilerOptions:{jsx:ts.JsxEmit.React,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;const exports={};vm.runInNewContext(compiled,{exports,require:id=>{if(id==='react')return {...React,__esModule:true,default:React};if(id==='antd')return antd;if(id==='@ant-design/icons')return {ArrowRightOutlined:'Arrow',LockOutlined:'Lock',UserOutlined:'User'};if(id in deps)return deps[id];throw Error(id)},sessionStorage,location,history,URLSearchParams,window:{addEventListener(){},removeEventListener(){}},console});return exports}
const access=load('DemoAccess.tsx',{});const {WorkspaceLogin}=load('WorkspaceLogin.tsx',{'../super-admin/AdminAuth':{default:()=>null},'../../shared/api/http':{},'../../shared/api/dataSource':{serverMode:false},'./DemoAccess':access});
const props={children:(user,logout)=>({user,logout})};
render(WorkspaceLogin,props);let screen=render(WorkspaceLogin,props);assert.equal(screen.type,access.DemoEntry);
function find(node,predicate){if(!node||typeof node!=='object')return; if(predicate(node))return node;for(const child of (node.props?.children??[]).flat(Infinity)){const result=find(child,predicate);if(result)return result}}
let login=render(access.DemoEntry,screen.props);const form=find(login,n=>n.props?.onFinish);form.props.onFinish({username:'democdfc',password:'wrong'});assert.equal(storage.has('prems.demo-access'),false);assert.equal(render(WorkspaceLogin,props).type,access.DemoEntry);
form.props.onFinish({username:'democdfc',password:'cdfc'});screen=render(WorkspaceLogin,props);assert.equal(screen.type,access.DemoWorkspacePicker);assert.equal(access.demoWorkspaces.length,11);assert.equal(new Set(access.demoWorkspaces.map(r=>r.role)).size,11);
for(const {role} of access.demoWorkspaces){screen.props.onChoose(role);const output=render(WorkspaceLogin,props);const workspace=output.props.children[0];assert.equal(workspace.user.role,role);assert.equal(location.pathname,'/login/'+role);await workspace.logout();screen=render(WorkspaceLogin,props);assert.equal(screen.type,access.DemoWorkspacePicker)}
screen.props.onSignOut();assert.equal(render(WorkspaceLogin,props).type,access.DemoEntry);assert.equal(storage.has('prems.demo-role'),false);
// A legacy saved role alone must never skip the new initial login.
storage.set('prems.demo-role','super-admin');location.pathname='/login/super-admin';render(WorkspaceLogin,props,'fresh');assert.equal(render(WorkspaceLogin,props,'fresh').type,access.DemoEntry);
const live=load('WorkspaceLogin.tsx',{'../super-admin/AdminAuth':{default:()=>null},'../../shared/api/http':{api:{get:()=>Promise.resolve({id:'server-user',name:'Server doctor',role:'doctor'})},http:async()=>null},'../../shared/api/dataSource':{serverMode:true},'./DemoAccess':access});
render(live.WorkspaceLogin,props,'server');await new Promise(r=>setTimeout(r,0));const authenticated=render(live.WorkspaceLogin,props,'server');assert.equal(authenticated.props.children[0].user.id,'server-user');
console.log('PASS demo access: wrong-password rejection, initial gate, all 11 roles, workspace logout, full signout and legacy direct-route restoration. Component callbacks tested with a hook/storage harness; browser visual check remains separate.');
