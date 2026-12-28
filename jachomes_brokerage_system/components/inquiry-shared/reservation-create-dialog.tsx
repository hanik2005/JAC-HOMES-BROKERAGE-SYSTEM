'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Swal from 'sweetalert2';
import { apiErrorMessage } from '@/api_func_js/common';
import { createReservation, getReservationProperties } from '@/api_func_js/inquiry';
import type { ReservationProperty, StaffUser } from './inquiry-shared-script/types';

type ReservationCreateDialogProps = {
  user: StaffUser;
  onClose: () => void;
  onCreated: () => void;
};

export default function ReservationCreateDialog({ user, onClose, onCreated }: ReservationCreateDialogProps) {
  const [properties, setProperties] = useState<ReservationProperty[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadMessage, setLoadMessage] = useState('');
  const [selectedPropertyId, setSelectedPropertyId] = useState('');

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
    setSaving(true);
    try {
      await createReservation({
        propertyId: Number(values.get('propertyId')),
        name: String(values.get('name') || ''),
        email: String(values.get('email') || ''),
        phone: String(values.get('phone') || ''),
        facebookName: String(values.get('facebookName') || ''),
        reservationAmount: String(values.get('reservationAmount') || ''),
        expiryDate: String(values.get('expiryDate') || ''),
        remarks: String(values.get('remarks') || ''),
      });
      onClose();
      onCreated();
      await Swal.fire({
        icon: 'success',
        title: 'Reservation recorded',
        text: 'The buyer was saved, the reservation was assigned to the property’s sales agent, and the property is now marked reserved.',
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
            <h2 id="create-reservation-title">Record a buyer reservation</h2>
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
          <label className="workspace-field"><span>Buyer full name *</span><input className="form-control" name="name" required maxLength={200} /></label>
          <label className="workspace-field"><span>Email address *</span><input className="form-control" name="email" type="email" required maxLength={255} /></label>
          <label className="workspace-field"><span>Contact number *</span><input className="form-control" name="phone" type="tel" required maxLength={30} /></label>
          <label className="workspace-field"><span>Facebook name</span><input className="form-control" name="facebookName" maxLength={255} placeholder="Optional" /></label>
          <label className="workspace-field"><span>Reservation amount</span><input className="form-control" name="reservationAmount" type="number" min="0" step="0.01" /></label>
          <label className="workspace-field"><span>Reservation expiry</span><input className="form-control" name="expiryDate" type="date" /></label>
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
