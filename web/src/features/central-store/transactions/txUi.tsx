import React from 'react';
import {Button,Descriptions,Dropdown,Modal,Space} from 'antd';
import {EllipsisOutlined} from '@ant-design/icons';

export type RowAction={key:string;label:string;danger?:boolean;onClick:()=>void};
// Row actions sit behind the ⋮ menu used across the stock transaction lists.
export function MoreActions({label,actions}:{label:string;actions:RowAction[]}){
 return <Dropdown trigger={['click']} placement="bottomRight" menu={{items:actions.map(a=>({key:a.key,label:a.label,danger:a.danger})),onClick:({key})=>actions.find(a=>a.key===key)?.onClick()}}><Button type="text" className="cs-more" aria-label={`Actions for ${label}`} icon={<EllipsisOutlined rotate={90} aria-hidden="true"/>}/></Dropdown>;
}
export const hospitalCaption='Illustrative hospital records · Quantities are shown in each item’s own unit.';

// Review dialog shown before a transaction posts (Confirm Stock Issue, Return Verification, Adjustment Approval).
export function ConfirmDialog({open,title,rows,note,confirmText,danger,onCancel,onConfirm}:{open:boolean;title:string;rows:[string,React.ReactNode][];note:React.ReactNode;confirmText:string;danger?:boolean;onCancel:()=>void;onConfirm:()=>void}){
 return <Modal open={open} onCancel={onCancel} footer={null} width={560} destroyOnHidden className="cs-confirm-modal" title={null}>
  <h2 className="cs-confirm-title">{title}</h2>
  <Descriptions className="cs-confirm-list" column={1} colon={false} size="small" items={rows.map(([label,children],i)=>({key:label+i,label,children}))}/>
  <p className="cs-confirm-text">{note}</p>
  <Space wrap><Button onClick={onCancel}>Go Back</Button><Button type="primary" danger={danger} onClick={onConfirm}>{confirmText}</Button></Space>
 </Modal>;
}
