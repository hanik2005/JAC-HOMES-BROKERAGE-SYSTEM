'use client';

import { useState, type FormEvent } from 'react';
import Swal from 'sweetalert2';
import { apiErrorMessage } from '@/api_func_js/common';
import { convertSellerLeadToListing } from '@/api_func_js/inquiry';
import { isBrokerRole, type Agent, type Inquiry, type StaffUser } from './brokerage-scripts/types';

type ListingConversionDialogProps = {
  inquiry: Inquiry;
  user: StaffUser;
  agents: Agent[];
  onClose: () => void;
  onCreated: () => void;
};

export default function ListingConversionDialog({
  inquiry,
  user,
  agents,
  onClose,
  onCreated,
}: ListingConversionDialogProps) {
  const broker = isBrokerRole(user.role);
  const developerOwned = inquiry.property_owner_type === 'developer';
  const needsAgentSelection = broker && !developerOwned;
  const [saving, setSaving] = useState(false);
  const availableOffers = inquiry.seller_properties.filter((offer) => offer.listing_property_id === null);
  const [selectedOfferId, setSelectedOfferId] = useState(availableOffers[0]?.seller_property_offer_id || 0);
  const selectedOffer = availableOffers.find((offer) => offer.seller_property_offer_id === selectedOfferId) || availableOffers[0];

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const listingTitle = String(values.get('listingTitle') || '').trim();
    const propertyType = String(values.get('propertyType') || '').trim();
    const location = String(values.get('location') || '').trim();
    const listPrice = String(values.get('listPrice') || '').trim();
    const description = String(values.get('description') || '').trim();
    const assignedAgentId = needsAgentSelection ? Number(values.get('assignedAgentId')) : undefined;
    if (!selectedOffer) return;

    const confirmation = await Swal.fire({
      title: 'Create this property listing?',
      text: 'The listing will be marked approved and available, linked to this seller lead, and made eligible for buyer reservations.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Create listing',
      cancelButtonText: 'Review details',
      confirmButtonColor: '#557d1b',
    });
    if (!confirmation.isConfirmed) return;

    setSaving(true);
    try {
      const result = await convertSellerLeadToListing({
        inquiryId: inquiry.client_inquiry_id,
        sellerPropertyOfferId: selectedOffer.seller_property_offer_id,
        listingTitle,
        propertyType,
        location,
        listPrice,
        description,
        assignedAgentId,
      });
      onClose();
      onCreated();
      await Swal.fire({
        icon: 'success',
        title: result.alreadyConverted ? 'Listing already exists' : 'Listing created',
        text: `${result.propertyCode} · ${result.propertyName} is approved and available for reservations.`,
        confirmButtonColor: '#557d1b',
      });
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        title: 'Could not create listing',
        text: apiErrorMessage(error, 'The seller lead may have changed. Refresh and try again.'),
        confirmButtonColor: '#557d1b',
      });
    } finally {
      setSaving(false);
    }
  };

  const defaultTitle = selectedOffer?.property_name
    || [selectedOffer?.property_type, selectedOffer?.location].filter(Boolean).join(' in ');

  return (
    <div className="inquiry-dialog-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !saving) onClose();
    }}>
      <section className="inquiry-dialog inquiry-create-dialog" role="dialog" aria-modal="true" aria-labelledby="listing-conversion-title">
        <div className="inquiry-dialog-head">
          <div>
            <span className="workspace-eyebrow">APPROVED SELLER LEAD · #{inquiry.client_inquiry_id}</span>
            <h2 id="listing-conversion-title">Create property listing</h2>
            <p>Complete the listing details. The buyer reservation form will use this property record.</p>
          </div>
          <button className="dialog-close" type="button" aria-label="Close listing form" onClick={onClose} disabled={saving}>×</button>
        </div>

        <div className="listing-conversion-owner">
          <span>REGISTERED OWNER</span>
          <b>{inquiry.property_owner_name || 'Not provided'}</b>
          <small>{developerOwned ? 'Company / developer · assigned to the broker' : `Individual / non-developer · ${inquiry.assigned_agent_name || 'agent assignment required'}`}</small>
        </div>

        <form className="inquiry-create-form" key={selectedOfferId} onSubmit={(event) => void submit(event)}>
          <label className="workspace-field inquiry-create-message">
            <span>Property offer to list *</span>
            <select className="form-select" value={selectedOffer?.seller_property_offer_id || ''} required onChange={(event) => setSelectedOfferId(Number(event.target.value))}>
              {availableOffers.map((offer) => <option value={offer.seller_property_offer_id} key={offer.seller_property_offer_id}>{offer.property_name || `${offer.property_type} in ${offer.location}`}</option>)}
            </select>
          </label>
          <label className="workspace-field inquiry-create-message">
            <span>Listing title *</span>
            <input className="form-control" name="listingTitle" required maxLength={255} defaultValue={selectedOffer?.property_name || defaultTitle} />
          </label>
          <label className="workspace-field">
            <span>Property type *</span>
            <input className="form-control" name="propertyType" required maxLength={100} defaultValue={selectedOffer?.property_type || inquiry.seller_property_type || ''} placeholder="House and lot, condo, land..." />
          </label>
          <label className="workspace-field">
            <span>Listing price (PHP) *</span>
            <input className="form-control" name="listPrice" type="number" min="0.01" step="0.01" required defaultValue={selectedOffer?.asking_price ?? inquiry.seller_asking_price ?? ''} />
          </label>
          <label className="workspace-field inquiry-create-message">
            <span>Property location *</span>
            <input className="form-control" name="location" required maxLength={255} defaultValue={selectedOffer?.location || inquiry.seller_property_location || ''} />
          </label>
          {needsAgentSelection && (
            <label className="workspace-field inquiry-create-message">
              <span>Assigned listing agent *</span>
              <select className="form-select" name="assignedAgentId" required defaultValue={inquiry.assigned_agent_id || ''}>
                <option value="" disabled>Choose an active listing agent</option>
                {agents.map((agent) => <option value={agent.agent_id} key={agent.agent_id}>{agent.agent_name}</option>)}
              </select>
              {!agents.length && <small>No active listing agent accounts are available.</small>}
            </label>
          )}
          {developerOwned && (
            <div className="workspace-field inquiry-create-message">
              <span>Reservation routing</span>
              <small>This developer listing will be assigned to the signed-in broker.</small>
            </div>
          )}
          <label className="workspace-field inquiry-create-message">
            <span>Public listing description</span>
            <textarea className="form-control" name="description" rows={3} maxLength={5000} placeholder="Optional details buyers can see" />
          </label>
          <div className="inquiry-create-actions">
            <button className="workspace-secondary-button" type="button" onClick={onClose} disabled={saving}>Cancel</button>
            <button className="workspace-primary-button" type="submit" disabled={saving || !selectedOffer || (needsAgentSelection && agents.length === 0)}>
              {saving ? 'Creating listing…' : 'Create available listing'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
