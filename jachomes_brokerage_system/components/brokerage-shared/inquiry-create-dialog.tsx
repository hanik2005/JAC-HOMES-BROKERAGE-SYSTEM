'use client';

import { useState, type FormEvent } from 'react';
import Swal from 'sweetalert2';
import { apiErrorMessage } from '@/api_func_js/common';
import { createInquiry } from '@/api_func_js/inquiry';
import { isBrokerRole, type Agent, type StaffUser } from './brokerage-scripts/types';

type InquiryCreateDialogProps = {
  user: StaffUser;
  agents: Agent[];
  onClose: () => void;
  onCreated: () => void;
};

export default function InquiryCreateDialog({ user, agents, onClose, onCreated }: InquiryCreateDialogProps) {
  const [saving, setSaving] = useState(false);
  const [ownerType, setOwnerType] = useState<'developer' | 'individual'>('individual');
  const [sellerProperties, setSellerProperties] = useState([
    { key: 1, name: '', type: '', location: '', askingPrice: '' },
  ]);
  const [nextPropertyKey, setNextPropertyKey] = useState(2);
  const broker = isBrokerRole(user.role);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setSaving(true);
    try {
      await createInquiry({
        inquiryKind: 'seller',
        name: values.get('name'),
        email: values.get('email'),
        phone: values.get('phone'),
        facebookName: values.get('facebookName'),
        message: values.get('message'),
        propertyOwnerType: values.get('propertyOwnerType'),
        propertyOwnerName: values.get('propertyOwnerName'),
        sellerProperties: sellerProperties.map(({ name, type, location, askingPrice }) => ({ name, type, location, askingPrice })),
        assignedAgentId: broker && ownerType === 'individual' ? values.get('assignedAgentId') : null,
      });
      onClose();
      onCreated();
      await Swal.fire({
        icon: 'success',
        title: 'Seller lead sent for broker review',
        text: ownerType === 'developer'
          ? 'Developer seller leads stay with the broker for review and handling.'
          : broker
            ? 'The selected sales agent, or the broker if left unassigned, will own the listing lead.'
            : 'You are the listing agent for this seller lead. Other agents can request to collaborate after broker review.',
        confirmButtonColor: '#557d1b',
      });
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        title: 'Could not save seller lead',
        text: apiErrorMessage(error, 'Check the API connection and try again.'),
        confirmButtonColor: '#557d1b',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="inquiry-dialog-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !saving) onClose();
    }}>
      <section className="inquiry-dialog inquiry-create-dialog" role="dialog" aria-modal="true" aria-labelledby="create-seller-lead-title">
        <div className="inquiry-dialog-head">
          <div>
            <span className="workspace-eyebrow">STAFF PROPERTY LEAD</span>
            <h2 id="create-seller-lead-title">Add a seller listing lead</h2>
            <p>Record an owner who wants to offer a property for sale.</p>
          </div>
          <button className="dialog-close" type="button" aria-label="Close seller lead form" onClick={onClose}>×</button>
        </div>
        <form className="inquiry-create-form" onSubmit={submit}>
          <label className="workspace-field"><span>Owner or contact name *</span><input className="form-control" name="name" required maxLength={200} /></label>
          <label className="workspace-field"><span>Email address *</span><input className="form-control" name="email" type="email" required maxLength={255} /></label>
          <label className="workspace-field"><span>Contact number *</span><input className="form-control" name="phone" type="tel" required maxLength={30} /></label>
          <label className="workspace-field"><span>Facebook name</span><input className="form-control" name="facebookName" maxLength={255} placeholder="Optional" /></label>
          {broker ? (
            <label className="workspace-field"><span>Owner type *</span><select className="form-select" name="propertyOwnerType" required value={ownerType} onChange={(event) => setOwnerType(event.target.value as 'developer' | 'individual')}><option value="developer">Company / developer</option><option value="individual">Individual / non-developer</option></select></label>
          ) : (
            <><input type="hidden" name="propertyOwnerType" value="individual" /><div className="workspace-field"><span>Owner type</span><b className="inquiry-readonly-value">Individual / non-developer</b><small>Developer seller leads are handled by the broker.</small></div></>
          )}
          <label className="workspace-field"><span>Registered owner or company *</span><input className="form-control" name="propertyOwnerName" required maxLength={255} /></label>
          <div className="seller-offers-form inquiry-create-message">
            <div className="seller-offers-heading">
              <div><b>Properties offered for sale</b><small>Add each property the owner wants to sell. The property name is optional.</small></div>
              <button className="workspace-secondary-button" type="button" onClick={() => {
                setSellerProperties((current) => [...current, { key: nextPropertyKey, name: '', type: '', location: '', askingPrice: '' }]);
                setNextPropertyKey((current) => current + 1);
              }} disabled={sellerProperties.length >= 20}>+ Add property</button>
            </div>
            {sellerProperties.map((property, index) => (
              <section className="seller-offer-card" key={property.key}>
                <div className="seller-offer-card-heading"><b>Property {index + 1}</b>{sellerProperties.length > 1 && <button type="button" className="seller-offer-remove" onClick={() => setSellerProperties((current) => current.filter((item) => item.key !== property.key))}>Remove</button>}</div>
                <label className="workspace-field"><span>Property name <small>(optional)</small></span><input className="form-control" value={property.name} maxLength={255} placeholder="Example: Greenview House" onChange={(event) => setSellerProperties((current) => current.map((item) => item.key === property.key ? { ...item, name: event.target.value } : item))} /></label>
                <label className="workspace-field"><span>Property type *</span><select className="form-select" value={property.type} required onChange={(event) => setSellerProperties((current) => current.map((item) => item.key === property.key ? { ...item, type: event.target.value } : item))}><option value="" disabled>Choose property type</option><option>House and Lot</option><option>Condominium</option><option>Townhouse</option><option>Residential Lot</option><option>Commercial Property</option><option>Other</option></select></label>
                <label className="workspace-field"><span>Property location *</span><input className="form-control" value={property.location} required maxLength={255} onChange={(event) => setSellerProperties((current) => current.map((item) => item.key === property.key ? { ...item, location: event.target.value } : item))} /></label>
                <label className="workspace-field"><span>Expected selling price</span><input className="form-control" type="number" min="0" step="0.01" value={property.askingPrice} onChange={(event) => setSellerProperties((current) => current.map((item) => item.key === property.key ? { ...item, askingPrice: event.target.value } : item))} /></label>
              </section>
            ))}
          </div>
          {broker && ownerType === 'developer' ? (
            <div className="workspace-field"><span>Listing lead owner</span><b className="inquiry-readonly-value">Broker-managed automatically</b></div>
          ) : broker ? (
            <label className="workspace-field"><span>Listing lead owner</span><select className="form-select" name="assignedAgentId" defaultValue=""><option value="">Broker-managed</option>{agents.map((agent) => <option value={agent.agent_id} key={agent.agent_id}>{agent.agent_name}</option>)}</select></label>
          ) : (
            <div className="workspace-field"><span>Listing lead owner</span><b className="inquiry-readonly-value">You, as the assigned sales agent</b></div>
          )}
          <label className="workspace-field inquiry-create-message"><span>Owner notes</span><textarea className="form-control" name="message" rows={3} maxLength={4000} /></label>
          <div className="inquiry-create-actions">
            <button className="workspace-secondary-button" type="button" onClick={onClose} disabled={saving}>Cancel</button>
            <button className="workspace-primary-button" type="submit" disabled={saving}>{saving ? 'Saving...' : 'Submit seller lead'}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
