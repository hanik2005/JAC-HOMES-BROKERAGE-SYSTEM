'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Swal from 'sweetalert2';
import { apiErrorMessage } from '@/api_func_js/common';
import { createReservation, getReservationProperties } from '@/api_func_js/inquiry';
import type { Inquiry, ReservationProperty, StaffUser } from './brokerage-scripts/types';

type ReservationCreateDialogProps = {
  user: StaffUser;
  inquiry?: Inquiry;
  onClose: () => void;
  onCreated: () => void;
};

export default function ReservationCreateDialog({ user, inquiry, onClose, onCreated }: ReservationCreateDialogProps) {
  const [properties, setProperties] = useState<ReservationProperty[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadMessage, setLoadMessage] = useState('');
  const [selectedPropertyId, setSelectedPropertyId] = useState('');
  const [paymentFrequency, setPaymentFrequency] = useState('monthly');

  useEffect(() => {
    let active = true;
    getReservationProperties()
      .then((items) => { if (active) setProperties(items); })
      .catch((error) => { if (active) setLoadMessage(apiErrorMessage(error, 'Could not load available assigned properties.')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const selectedProperty = properties.find((property) => property.property_id === Number(selectedPropertyId));

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const installmentAmount = String(values.get('installmentAmount') || '');
    const installmentCount = String(values.get('installmentCount') || '');
    const firstPaymentDueDate = String(values.get('firstPaymentDueDate') || '');
    const secondMonthlyPaymentDay = String(values.get('secondMonthlyPaymentDay') || '');
    const hasPaymentTerms = Boolean(installmentAmount || installmentCount || firstPaymentDueDate);
    if (hasPaymentTerms && (!installmentAmount || !installmentCount || !firstPaymentDueDate
      || (paymentFrequency === 'twice_monthly' && !secondMonthlyPaymentDay))) {
      await Swal.fire({
        icon: 'warning',
        title: 'Complete the contract payment terms',
        text: 'Enter an installment amount, installment count, and first due date together. Twice-monthly terms also need a second due day. Leave the schedule fields blank until terms are agreed.',
        confirmButtonColor: '#557d1b',
      });
      return;
    }
    setSaving(true);
    try {
      await createReservation({
        inquiryId: inquiry?.client_inquiry_id,
        propertyId: Number(values.get('propertyId')),
        name: inquiry?.buyer_name || String(values.get('name') || ''),
        email: inquiry?.email || String(values.get('email') || ''),
        phone: inquiry?.phone_number || String(values.get('phone') || ''),
        facebookName: inquiry?.facebook_name || String(values.get('facebookName') || ''),
        reservationAmount: String(values.get('reservationAmount') || ''),
        expiryDate: String(values.get('expiryDate') || ''),
        contractType: String(values.get('contractType') || '') as 'contract_to_sell' | 'contract_of_sale' | 'pending',
        contractPrice: String(values.get('contractPrice') || ''),
        installmentAmount,
        installmentCount,
        firstPaymentDueDate,
        paymentFrequency: hasPaymentTerms ? paymentFrequency as 'weekly' | 'biweekly' | 'twice_monthly' | 'monthly' : undefined,
        secondMonthlyPaymentDay: hasPaymentTerms && paymentFrequency === 'twice_monthly' ? secondMonthlyPaymentDay : undefined,
        remarks: String(values.get('remarks') || ''),
      });
      onClose();
      onCreated();
      await Swal.fire({
        icon: 'success',
        title: 'Reservation recorded',
        text: inquiry
          ? 'The buyer lead is now a reservation, and the selected property is marked reserved.'
          : 'The buyer and reservation were saved, and the selected property is marked reserved.',
        confirmButtonColor: '#557d1b',
      });
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        title: 'Could not record reservation',
        text: apiErrorMessage(error, 'The property may no longer be available. Refresh and try again.'),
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
      <section className="inquiry-dialog inquiry-create-dialog" role="dialog" aria-modal="true" aria-labelledby="create-reservation-title">
        <div className="inquiry-dialog-head">
          <div>
            <span className="workspace-eyebrow">STAFF PROPERTY RESERVATION</span>
            <h2 id="create-reservation-title">{inquiry ? `Reserve a property for ${inquiry.buyer_name}` : 'Record a buyer reservation'}</h2>
            <p>Only available listings assigned to {user.name} can be selected for this reservation.</p>
          </div>
          <button className="dialog-close" type="button" aria-label="Close reservation form" onClick={onClose}>×</button>
        </div>
        {loadMessage && <div className="workspace-error-banner" role="alert">{loadMessage}</div>}
        <form className="inquiry-create-form" onSubmit={submit}>
          <label className="workspace-field inquiry-create-message">
            <span>Your available listing *</span>
            <select className="form-select" name="propertyId" required value={selectedPropertyId} onChange={(event) => setSelectedPropertyId(event.target.value)} disabled={loading || properties.length === 0}>
              <option value="" disabled>{loading ? 'Loading your available listings…' : 'Choose your listing'}</option>
              {properties.map((property) => (
                <option value={property.property_id} key={property.property_id}>
                  {property.property_name || property.property_title} ({property.property_code})
                </option>
              ))}
            </select>
            {!loading && properties.length === 0 && !loadMessage && <small>No approved available listing is assigned to your active agent profile. Ask the administrator to assign a listing before recording its reservation.</small>}
          </label>
          {selectedProperty?.assigned_agent_name && (
            <div className="workspace-field inquiry-create-message"><span>Reservation routing</span><small>Automatically assigned to {selectedProperty.assigned_agent_name}.</small></div>
          )}
          {inquiry ? (
            <div className="reservation-buyer-card">
              <span className="workspace-eyebrow">BUYER FROM NEW LEAD</span>
              <b>{inquiry.buyer_name}</b>
              <small>{inquiry.email} · {inquiry.phone_number}</small>
              {inquiry.facebook_name && <small>Facebook: {inquiry.facebook_name}</small>}
            </div>
          ) : (
            <>
              <label className="workspace-field"><span>Buyer full name *</span><input className="form-control" name="name" required maxLength={200} /></label>
              <label className="workspace-field"><span>Email address *</span><input className="form-control" name="email" type="email" required maxLength={255} /></label>
              <label className="workspace-field"><span>Contact number *</span><input className="form-control" name="phone" type="tel" required maxLength={30} /></label>
              <label className="workspace-field"><span>Facebook name</span><input className="form-control" name="facebookName" maxLength={255} placeholder="Optional" /></label>
            </>
          )}
          <label className="workspace-field"><span>Payment contract *</span><select className="form-select" name="contractType" required defaultValue=""><option value="" disabled>Choose contract basis</option><option value="contract_to_sell">Contract to Sell</option><option value="contract_of_sale">Contract of Sale</option><option value="pending">Terms not finalized</option></select></label>
          <label className="workspace-field"><span>Contract price</span><input className="form-control" name="contractPrice" type="number" min="0.01" step="0.01" placeholder="Optional" /></label>
          <label className="workspace-field"><span>Reservation / initial amount</span><input className="form-control" name="reservationAmount" type="number" min="0" step="0.01" /></label>
          <label className="workspace-field"><span>Reservation expiry</span><input className="form-control" name="expiryDate" type="date" /></label>
          <div className="payment-terms-form inquiry-create-message">
            <div><b>Contract installment terms</b><small>Set these from the agreed Contract to Sell or Contract of Sale. Leave the schedule blank if payment terms are not finalized.</small></div>
            <label className="workspace-field"><span>Amount per installment</span><input className="form-control" name="installmentAmount" type="number" min="0.01" step="0.01" placeholder="PHP per installment" /></label>
            <label className="workspace-field"><span>Number of installments</span><input className="form-control" name="installmentCount" type="number" min="1" max="600" step="1" placeholder="Total payments" /></label>
            <label className="workspace-field"><span>Payment frequency</span><select className="form-select" name="paymentFrequency" value={paymentFrequency} onChange={(event) => setPaymentFrequency(event.target.value)}><option value="weekly">Weekly</option><option value="biweekly">Every 2 weeks</option><option value="twice_monthly">Twice monthly</option><option value="monthly">Monthly</option></select></label>
            <label className="workspace-field"><span>First payment due date</span><input className="form-control" name="firstPaymentDueDate" type="date" /></label>
            {paymentFrequency === 'twice_monthly' && <label className="workspace-field"><span>Second due day of month</span><input className="form-control" name="secondMonthlyPaymentDay" type="number" min="1" max="31" step="1" defaultValue="15" /><small>The first due date sets the first recurring due day; this sets the second.</small></label>}
          </div>
          <label className="workspace-field inquiry-create-message"><span>Reservation notes</span><textarea className="form-control" name="remarks" rows={3} maxLength={4000} /></label>
          <div className="inquiry-create-actions">
            <button className="workspace-secondary-button" type="button" onClick={onClose} disabled={saving}>Cancel</button>
            <button className="workspace-primary-button" type="submit" disabled={saving || loading || properties.length === 0}>{saving ? 'Saving…' : 'Create reservation'}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
