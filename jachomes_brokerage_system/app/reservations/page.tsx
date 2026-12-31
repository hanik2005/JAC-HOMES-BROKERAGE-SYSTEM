'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiErrorMessage } from '@/api_func_js/common';
import { getReservations } from '@/api_func_js/inquiry';
import InquirySectionLayout from '@/components/brokerage-shared/inquiry-section-layout';
import LoginRedirect from '@/components/brokerage-shared/login-redirect';
import useInquiryController from '@/components/brokerage-shared/brokerage-scripts/use-inquiry-controller';
import type { Reservation } from '@/components/brokerage-shared/brokerage-scripts/types';
import { displayDate, viewTitles } from '@/components/brokerage-shared/brokerage-scripts/types';
import TablePagination, { useTablePagination } from '@/components/brokerage-shared/table-pagination';

const money = (amount: number) => `₱${Number(amount).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const frequencyLabel = (frequency: Reservation['payment_frequency']) => frequency === 'weekly'
  ? 'Weekly'
  : frequency === 'biweekly'
    ? 'Every 2 weeks'
    : frequency === 'twice_monthly'
      ? 'Twice monthly'
      : frequency === 'monthly'
        ? 'Monthly'
        : 'Not scheduled';

export default function ReservationsPage() {
  const page = useInquiryController();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const copy = viewTitles.reservations;
  const { page: currentPage, pageCount, pageItems, pageSize, setPage } = useTablePagination(reservations);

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
            <thead><tr><th>BUYER</th><th>PROPERTY</th><th>ASSIGNED AGENT</th><th>DATE</th><th>CONTRACT</th><th>INSTALLMENT TERMS</th><th>FIRST DUE</th><th>RESERVATION AMOUNT</th><th>STATUS</th><th>EXPIRY</th></tr></thead>
            <tbody>
              {pageItems.map((reservation) => (
                <tr key={reservation.reservation_id}>
                  <td><div className="buyer-cell"><div><b>{reservation.buyer_name}</b><small>{reservation.email} · {reservation.phone_number}</small></div></div></td>
                  <td><b className="table-property-name">{reservation.property_name || reservation.property_title}</b><small className="table-subline">{reservation.property_code} · {reservation.project_id ? reservation.developer_name || 'Developer property' : 'Individual property'}</small></td>
                  <td>{reservation.assigned_agent_name || 'Agent unavailable'}</td>
                  <td>{displayDate(reservation.reservation_date)}</td>
                  <td><b>{reservation.contract_type === 'contract_to_sell' ? 'Contract to Sell' : reservation.contract_type === 'contract_of_sale' ? 'Contract of Sale' : reservation.contract_type === 'pending' ? 'Terms pending' : 'Not set'}</b>{reservation.contract_price !== null && <small className="table-subline">{money(reservation.contract_price)}</small>}</td>
                  <td>{reservation.installment_amount === null ? 'Not scheduled' : <><b>{money(reservation.installment_amount)} × {reservation.installment_count}</b><small className="table-subline">{frequencyLabel(reservation.payment_frequency)}{reservation.payment_frequency === 'twice_monthly' && reservation.second_monthly_payment_day ? ` · second due day ${reservation.second_monthly_payment_day}` : ''}</small></>}</td>
                  <td>{reservation.first_payment_due_date ? displayDate(reservation.first_payment_due_date) : 'Not set'}</td>
                  <td>{reservation.reservation_amount === null ? 'Not recorded' : money(reservation.reservation_amount)}</td>
                  <td><span className={`inquiry-status status-${reservation.reservation_status}`}>{reservation.reservation_status}</span></td>
                  <td>{reservation.expiry_date ? displayDate(reservation.expiry_date) : 'No expiry'}</td>
                </tr>
              ))}
              {!reservations.length && <tr><td colSpan={10}><div className="inquiry-empty"><b>{loading ? 'Loading reservations…' : 'No reservations recorded yet.'}</b><small>Use “Record reservation” after a buyer is ready to reserve an assigned property.</small></div></td></tr>}
            </tbody>
          </table>
        </div>
        <TablePagination itemCount={reservations.length} page={currentPage} pageCount={pageCount} pageSize={pageSize} onPageChange={setPage} />
      </section>
    </InquirySectionLayout>
  );
}
