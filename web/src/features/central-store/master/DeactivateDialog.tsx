import {Button,Modal,Space} from 'antd';

// Status confirmation used for every master record (items, categories, vendors, locations). A non-empty blocker list disables the confirm action.
export default function DeactivateDialog({open,kind,record,active,blockers,clearText,description,onCancel,onConfirm}:{open:boolean;kind:'Item'|'Category'|'Vendor'|'Store Location';record:string;active:boolean;blockers:string[];clearText:string;description:string;onCancel:()=>void;onConfirm:()=>void}){
 const action=active?'Deactivate':'Reactivate',blocked=active&&blockers.length>0;
 return <Modal open={open} onCancel={onCancel} footer={null} width={560} destroyOnHidden title={null} className="cs-confirm-modal">
  <h2 className="cs-confirm-title">{action} {kind}?</h2>
  <p className="cs-status-line">{record}</p>
  <p className="cs-caption">Current: {active?'Active':'Inactive'} → New: {active?'Inactive':'Active'}{blocked?' · Blocked':''}</p>
  <p className="cs-confirm-text">{description}</p>
  <div className="cs-dialog-note">{blocked?<p>{blockers.join('; ')}. Resolve these dependencies through an authorized process before trying again.</p>:<p>{clearText}</p>}</div>
  <Space wrap className="cs-form-row"><Button onClick={onCancel}>Cancel</Button><Button type="primary" disabled={blocked} onClick={onConfirm}>{action}</Button></Space>
  <p className="cs-caption cs-form-row">{blocked?'Deactivation is unavailable until the listed blockers are resolved.':'Authorized users only. Status changes never directly alter stock.'}</p>
 </Modal>;
}
