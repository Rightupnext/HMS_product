import React from 'react';
import {Button,Modal} from 'antd';
import {CheckOutlined} from '@ant-design/icons';

type Action={label:string;onClick:()=>void};

/** Confirmation shown after a record is saved (patient, visit, admission, appointment...). */
export function SuccessDialog({open,title,subtitle,details,secondary,primary}:{open:boolean;title:string;subtitle:string;details:[string,string][];secondary:Action;primary:Action}){
 return <Modal className="pr-success" open={open} footer={null} closable={false} mask={{closable:false}} keyboard={false} centered width={520} styles={{mask:{background:'rgba(55,60,68,.55)'}}} aria-labelledby="pr-success-title">
  <span className="pr-success-icon"><CheckOutlined aria-hidden="true"/></span>
  <h2 id="pr-success-title">{title}</h2>
  <p>{subtitle}</p>
  <dl className="pr-success-details">{details.map(([k,v])=><div key={k}><dt>{k}:</dt><dd>{v}</dd></div>)}</dl>
  <div className="pr-success-actions"><Button onClick={secondary.onClick}>{secondary.label}</Button><Button className="pr-success-primary" autoFocus onClick={primary.onClick}>{primary.label}</Button></div>
 </Modal>
}

/** Small centred dialog with a light Cancel and a blue-grey confirm button (transfer, discharge...). */
export function ActionDialog({title,width=560,onClose,children}:{title:React.ReactNode;width?:number;onClose:()=>void;children:React.ReactNode}){
 return <Modal className="ip-dialog" open title={title} onCancel={onClose} footer={null} width={width} centered styles={{mask:{background:'rgba(55,60,68,.55)'}}}>{children}</Modal>
}
export function DialogActions({onCancel,confirmLabel,loading,disabled}:{onCancel:()=>void;confirmLabel:string;loading?:boolean;disabled?:boolean}){
 return <div className="pr-success-actions ip-dialog-actions"><Button onClick={onCancel}>Cancel</Button><Button className="pr-success-primary" htmlType="submit" loading={loading} disabled={disabled}>{confirmLabel}</Button></div>
}
