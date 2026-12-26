import type { Agent, Inquiry } from './types';
import { displayDate, statusLabels } from './types';

type InquiryDetailsDialogProps = {
  inquiry: Inquiry;
  agents: Agent[];
  onClose: () => void;
  onStatusChange: (inquiry: Inquiry, status: string) => void;
  onAgentChange: (inquiry: Inquiry, agentId: number | null) => void;
};

export default function InquiryDetailsDialog({
  inquiry,
  agents,
  onClose,
  onStatusChange,
  onAgentChange,
}: InquiryDetailsDialogProps) {
  return (
    <div className="inquiry-dialog-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="inquiry-dialog" role="dialog" aria-modal="true" aria-labelledby="inquiry-dialog-title">
        <div className="inquiry-dialog-head">
          <div><span className="workspace-eyebrow">INQUIRY #{inquiry.client_inquiry_id}</span><h2 id="inquiry-dialog-title">{inquiry.buyer_name}</h2><p>Received {displayDate(inquiry.inquiry_date)}</p></div>
          <button className="dialog-close" type="button" aria-label="Close inquiry details" onClick={onClose}>×</button>
        </div>
        <div className="inquiry-detail-contact">
          <a href={`mailto:${inquiry.email}`}><span>✉</span><div><small>EMAIL</small><b>{inquiry.email}</b></div></a>
          <a href={`tel:${inquiry.phone_number}`}><span>⌕</span><div><small>CONTACT NUMBER</small><b>{inquiry.phone_number}</b></div></a>
        </div>
        <div className="inquiry-detail-block"><span>PROPERTY OF INTEREST</span><b>{inquiry.property_name || inquiry.inquiry_type || 'General inquiry'}</b><small>{inquiry.property_code || inquiry.property_type || 'No specific listing selected'}</small></div>
        <div className="inquiry-message-block"><span>BUYER MESSAGE</span><p>{inquiry.inquiry_message || 'No additional message was provided.'}</p></div>
        <div className="inquiry-manage-grid">
          <label className="workspace-field"><span>Inquiry stage</span><select className="form-select" value={inquiry.inquiry_status} onChange={(event) => onStatusChange(inquiry, event.target.value)}>
            {Object.entries(statusLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
          </select></label>
          <label className="workspace-field"><span>Assigned sales agent</span><select className="form-select" value={inquiry.assigned_agent_id || ''} onChange={(event) => onAgentChange(inquiry, event.target.value ? Number(event.target.value) : null)}>
            <option value="">Not assigned</option>
            {agents.map((agent) => <option value={agent.agent_id} key={agent.agent_id}>{agent.agent_name}</option>)}
          </select></label>
        </div>
        <div className="inquiry-dialog-footer"><small>Confirm appointment details with the buyer before marking a viewing as scheduled.</small><button className="workspace-primary-button" type="button" onClick={onClose}>Done</button></div>
      </section>
    </div>
  );
}
