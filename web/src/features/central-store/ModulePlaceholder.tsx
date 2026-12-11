import {Button,Card,Empty,Space} from 'antd';
import type {StoreNav} from './CentralStoreWorkspace';

export default function ModulePlaceholder({title,go}:{title:string;go:StoreNav}){
 return <Card className="cs-card"><Empty description={<><h3 className="cs-empty-title">{title}</h3><p className="cs-caption">This central store screen is not part of the supplied designs yet. Stock records are unchanged.</p></>}><Space wrap><Button type="primary" onClick={()=>go({view:'dashboard'})}>Back to dashboard</Button><Button onClick={()=>go({view:'inventory'})}>Inventory Management</Button></Space></Empty></Card>
}
