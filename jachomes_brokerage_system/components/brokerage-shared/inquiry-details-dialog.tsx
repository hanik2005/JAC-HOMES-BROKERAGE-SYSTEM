import type { Agent, Inquiry } from './brokerage-scripts/types';
import { approvalStatusLabels, displayDate, statusLabels } from './brokerage-scripts/types';

type InquiryDetailsDialogProps = {
  inquiry: Inquiry;
  agents: Agent[];
  canReview: boolean;
  canAssign: boolean;
  canConvertToListing: boolean;
  onClose: () => void;
  onConvertToListing: (inquiry: Inquiry) => void;
  onAgentChange: (inquiry: Inquiry, agentId: number | null) => void;
  onDecision: (inquiry: Inquiry, decision: 'approved' | 'rejected') => void;
};

export default function InquiryDetailsDialog({
  inquiry,
  agents,
  canReview,
  canAssign,
  canConvertToListing,
  onClose,
  onConvertToListing,
  onAgentChange,
  onDecision,
}: InquiryDetailsDialogProps) {
  const seller = inquiry.inquiry_kind === 'seller';
  const approved = inquiry.approval_status === 'approved';

  return (
    <div className="inquiry-dialog-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="inquiry-dialog" role="dialog" aria-modal="true" aria-labelledby="inquiry-dialog-title">
        <div className="inquiry-dialog-head">
          <div>
            <span className="workspace-eyebrow">INQUIRY #{inquiry.client_inquiry_id} · {seller ? 'SELLER LEAD' : 'BUYER LEAD'}</span>
            <h2 id="inquiry-dialog-title">{inquiry.buyer_name}</h2>
            <p>Received {displayDate(inquiry.inquiry_date)} · Added by {inquiry.created_by_name || 'None'}</p>
          </div>
          <button className="dialog-close" type="button" aria-label="Close inquiry details" onClick={onClose}>×</button>
        </div>

        <div className="inquiry-detail-contact">
          <a href={`mailto:${inquiry.email}`}><span aria-hidden="true">✉</span><div><small>EMAIL</small><b>{inquiry.email}</b></div></a>
          <a href={`tel:${inquiry.phone_number}`}><span aria-hidden="true">⌕</span><div><small>CONTACT NUMBER</small><b>{inquiry.phone_number}</b></div></a>
          <div><span aria-hidden="true">f</span><div><small>FACEBOOK NAME</small><b>{inquiry.facebook_name || 'Not provided'}</b></div></div>
        </div>

        {seller ? (
          <div className="inquiry-seller-details">
            <div><span>PROPERTY NAME</span><b>{inquiry.seller_properties[0]?.property_name || 'Not provided (optional)'}</b></div>
            <div><span>PROPERTY TYPE</span><b>{inquiry.seller_property_type || 'Not provided'}</b></div>
            <div><span>OWNER TYPE</span><b>{inquiry.property_owner_type === 'developer' ? 'Company / developer' : 'Individual / non-developer'}</b></div>
            <div><span>REGISTERED OWNER</span><b>{inquiry.property_owner_name || 'Not provided'}</b></div>
            <div><span>PROPERTY LOCATION</span><b>{inquiry.seller_property_location || 'Not provided'}</b></div>
            <div><span>EXPECTED SELLING PRICE</span><b>{inquiry.seller_asking_price === null ? 'Not provided' : `₱${Number(inquiry.seller_asking_price).toLocaleString('en-PH')}`}</b></div>
          </div>
        ) : (
          <div className="inquiry-detail-block">
            <span>PROPERTY OF INTEREST</span>
            <b>{inquiry.property_name || inquiry.inquiry_type || 'General inquiry'}</b>
            <small>{inquiry.property_code || inquiry.property_type || 'No specific listing selected'}</small>
          </div>
        )}

        {seller && inquiry.seller_properties.length > 1 && (
          <div className="seller-property-offer-list">
            <h3>All property offers ({inquiry.seller_properties.length})</h3>
            {inquiry.seller_properties.map((property, index) => (
              <article className="seller-property-detail-card" key={property.seller_property_offer_id}>
                <div><span>PROPERTY {index + 1}</span><b>{property.property_name || 'Name not provided'}</b></div>
                <div><span>PROPERTY TYPE</span><b>{property.property_type}</b></div>
                <div><span>PROPERTY LOCATION</span><b>{property.location}</b></div>
                <div><span>EXPECTED SELLING PRICE</span><b>{property.asking_price === null ? 'Not provided' : `₱${Number(property.asking_price).toLocaleString('en-PH')}`}</b></div>
                {property.listing_property_id !== null && <div className="seller-property-listed"><span>LISTING CREATED</span><b>{property.listing_property_code || `Property #${property.listing_property_id}`} · {property.listing_property_name || property.property_name || property.property_type}</b></div>}
              </article>
            ))}
          </div>
        )}

        {seller && inquiry.seller_properties.length <= 1 && inquiry.property_id !== null && (
          <div className="listing-conversion-owner listing-conversion-created">
            <span>PROPERTY LISTING CREATED</span>
            <b>{inquiry.property_code || `Property #${inquiry.property_id}`} · {inquiry.property_name || 'Linked listing'}</b>
            <small>This property is linked to the seller lead and can be selected for a buyer reservation while it is available.</small>
          </div>
        )}

        <div className="inquiry-approval-line">
          <span className={`approval-status approval-${inquiry.approval_status}`}>
            {approvalStatusLabels[inquiry.approval_status]}
          </span>
          {inquiry.reviewed_by_name && <small>by {inquiry.reviewed_by_name}</small>}
        </div>
        {inquiry.rejection_reason && <div className="inquiry-rejection-note"><b>Rejection reason</b><p>{inquiry.rejection_reason}</p></div>}
        <div className="inquiry-message-block">
          <span>{seller ? 'SELLER NOTES' : 'BUYER MESSAGE'}</span>
          <p>{inquiry.inquiry_message || 'No additional details were provided.'}</p>
        </div>

        {approved && (
          <div className="inquiry-manage-grid">
            {!seller ? (
              <div className="workspace-field"><span>Lead status</span><b className="inquiry-readonly-value">{statusLabels[inquiry.inquiry_status] || inquiry.inquiry_status}</b></div>
            ) : null}
            {seller && inquiry.property_owner_type === 'developer' ? (
              <div className="workspace-field"><span>Assigned sales agent</span><b className="inquiry-readonly-value">Broker-managed automatically</b></div>
            ) : canAssign ? (
              <label className="workspace-field">
                <span>Assigned handler / agent</span>
                <select className="form-select" value={inquiry.assigned_agent_id || ''} onChange={(event) => onAgentChange(inquiry, event.target.value ? Number(event.target.value) : null)}>
                  <option value="">Not assigned</option>
                  {agents.map((agent) => <option value={agent.agent_id} key={agent.agent_id}>{agent.agent_name}</option>)}
                </select>
              </label>
            ) : (
              <div className="workspace-field"><span>Assigned handler / agent</span><b className="inquiry-readonly-value">{inquiry.assigned_agent_name || 'Not assigned'}</b></div>
            )}
          </div>
        )}

        <div className="inquiry-dialog-footer">
          <div className="inquiry-dialog-footer-actions">
          {seller && inquiry.approval_status === 'approved' && inquiry.seller_properties.some((property) => property.listing_property_id === null) && canConvertToListing && (
            <button className="workspace-primary-button" type="button" onClick={() => onConvertToListing(inquiry)}>Create property listing</button>
          )}
          {canReview && inquiry.approval_status === 'pending_review' ? (
            <div className="inquiry-review-actions">
              <button className="inquiry-reject-button" type="button" onClick={() => onDecision(inquiry, 'rejected')}>Reject inquiry</button>
              <button className="workspace-primary-button" type="button" onClick={() => onDecision(inquiry, 'approved')}>Approve inquiry</button>
            </div>
          ) : !inquiry.can_edit ? (
              <small>The assigned handler can manage this lead. Administrators have view-only access after assignment.</small>
          ) : !seller && (
              <small>Use Reserve property when the buyer is ready to choose a listing.</small>
          )}
          </div>
          <button className="workspace-secondary-button" type="button" onClick={onClose}>Close</button>
        </div>
      </section>
    </div>
  );
}
