'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiErrorMessage } from '@/api_func_js/common';
import { getReservations } from '@/api_func_js/inquiry';
import InquirySectionLayout from '@/components/brokerage-shared/inquiry-section-layout';
import LoginRedirect from '@/components/brokerage-shared/login-redirect';
import useInquiryController from '@/components/brokerage-shared/brokerage-scripts/use-inquiry-controller';
import type { Reservation } from '@/components/brokerage-shared/brokerage-scripts/types';
import { displayDate, viewTitles } from '@/components/brokerage-shared/brokerage-scripts/types';

export default function ReservationsPage() {
  const page = useInquiryController();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const copy = viewTitles.reservations;

  const loadReservations = useCallback(async () => {
    setLoading(true);
    try {
      setReservations(await getReservations());
      setMessage('');
    } catch (error) {
      setMessage(apiErrorMessage(error, 'Could not load reservations.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!page.user) return;
    let active = true;
    getReservations()
      .then((items) => {
        if (!active) return;
        setReservations(items);
        setMessage('');
      })
      .catch((error) => {
        if (active) setMessage(apiErrorMessage(error, 'Could not load reservations.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [page.user]);

  if (!page.sessionReady) return <main className="workspace-loading"><span className="loading-spinner" />Checking staff sign-in…</main>;
  if (!page.user) return <LoginRedirect />;

  return (
    <InquirySectionLayout
      section="reservations"
      title={copy.title}
      description={copy.description}
      user={page.user}
      agents={page.agents}
      message={message || page.sessionMessage}
      loading={loading}
      onRefresh={() => void loadReservations()}
      onSignOut={() => void page.handleSignOut()}
    >
      <section className="inquiry-table-panel">
        <div className="inquiry-table-heading">
          <div><h2>Recorded property reservations</h2><p>Each reservation is routed to the selected property’s assigned sales agent.</p></div>
        </div>
        <div className="inquiry-table-scroll">
          <table className="inquiry-table">
            <thead><tr><th>BUYER</th><th>PROPERTY</th><th>ASSIGNED AGENT</th><th>DATE</th><th>CONTRACT</th><th>MONTHLY PAYMENT</th><th>FIRST DUE</th><th>RESERVATION AMOUNT</th><th>STATUS</th><th>EXPIRY</th></tr></thead>
            <tbody>
              {reservations.map((reservation) => (
                <tr key={reservation.reservation_id}>
                  <td><div className="buyer-cell"><div><b>{reservation.buyer_name}</b><small>{reservation.email} · {reservation.phone_number}</small></div></div></td>
                  <td><b className="table-property-name">{reservation.property_name || reservation.property_title}</b><small className="table-subline">{reservation.property_code} · {reservation.project_id ? reservation.developer_name || 'Developer property' : 'Individual property'}</small></td>
                  <td>{reservation.assigned_agent_name || 'Agent unavailable'}</td>
                  <td>{displayDate(reservation.reservation_date)}</td>
                  <td><b>{reservation.contract_type === 'contract_to_sell' ? 'Contract to Sell' : reservation.contract_type === 'contract_of_sale' ? 'Contract of Sale' : reservation.contract_type === 'pending' ? 'Terms pending' : 'Not set'}</b>{reservation.contract_price !== null && <small className="table-subline">{`₱${Number(reservation.contract_price).toLocaleString('en-PH')}`}</small>}</td>
                  <td>{reservation.monthly_installment_amount === null ? 'Not scheduled' : `₱${Number(reservation.monthly_installment_amount).toLocaleString('en-PH')} × ${reservation.installment_count}`}</td>
                  <td>{reservation.first_payment_due_date ? displayDate(reservation.first_payment_due_date) : 'Not set'}</td>
                  <td>{reservation.reservation_amount === null ? 'Not recorded' : `₱${Number(reservation.reservation_amount).toLocaleString('en-PH')}`}</td>
                  <td><span className={`inquiry-status status-${reservation.reservation_status}`}>{reservation.reservation_status}</span></td>
                  <td>{reservation.expiry_date ? displayDate(reservation.expiry_date) : 'No expiry'}</td>
                </tr>
              ))}
              {!reservations.length && <tr><td colSpan={10}><div className="inquiry-empty"><b>{loading ? 'Loading reservations…' : 'No reservations recorded yet.'}</b><small>Use “Record reservation” after a buyer is ready to reserve an assigned property.</small></div></td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </InquirySectionLayout>
  );
}
