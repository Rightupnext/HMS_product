import {Button,Card,Empty,Space} from 'antd';
import type {Indent} from './indentData';
import type {StoreNav} from './CentralStoreWorkspace';

export default function DeleteIndentConfirm({indent,go,onDelete}:{indent?:Indent;go:StoreNav;onDelete:(id:string)=>void}){
 if(!indent||indent.status!=='Draft')return <Card className="cs-card cs-confirm-card"><Empty description={indent?`${indent.id} is ${indent.status}. Only Draft indents can be deleted.`:'Draft indent not found.'}/><Button onClick={()=>go({view:'indents'})}>Back to Indent List</Button></Card>;
 return <Card className="cs-card cs-confirm-card">
  <h2 className="cs-confirm-title">Delete Draft Indent?</h2>
  <p className="cs-caption">{indent.id} · {indent.department} · {indent.items.length} requested {indent.items.length===1?'item':'items'}</p>
  <p className="cs-confirm-text">This deletes the saved draft. Submitted, issued or cancelled records cannot be deleted through this action.</p>
  <p className="cs-confirm-text">Deleting this draft does not change inventory.</p>
  <Space wrap><Button onClick={()=>go({view:'indents'})}>Keep Draft</Button><Button danger type="primary" onClick={()=>onDelete(indent.id)}>Delete Draft</Button></Space>
 </Card>
}
