import {Button,Dropdown,Space} from 'antd';
import {MoreOutlined} from '@ant-design/icons';
export type RowAction={key:string;label:string;onClick:()=>void;danger?:boolean;disabled?:boolean};
export default function RowActions({label='View',onOpen,actions=[],context='record'}:{label?:string;onOpen:()=>void;actions?:RowAction[];context?:string}){return <Space size={6} wrap><Button size="small" type="primary" onClick={onOpen}>{label}</Button>{actions.length>0&&<Dropdown trigger={['click']} placement="bottomRight" menu={{items:actions.map(({key,label,danger,disabled})=>({key,label,danger,disabled})),onClick:({key})=>actions.find(a=>a.key===key)?.onClick()}}><Button size="small" aria-label={'More actions for '+context} icon={<MoreOutlined/>}/></Dropdown>}</Space>}
