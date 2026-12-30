'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Swal from 'sweetalert2';
import { apiErrorMessage } from '@/api_func_js/common';
import { getMonthlyPayments, recordMonthlyPayment } from '@/api_func_js/inquiry';
import InquirySectionLayout from '@/components/brokerage-shared/inquiry-section-layout';
import LoginRedirect from '@/components/brokerage-shared/login-redirect';
import useInquiryController from '@/components/brokerage-shared/brokerage-scripts/use-inquiry-controller';
import type { PaymentScheduleItem } from '@/components/brokerage-shared/brokerage-scripts/types';
import { canCreateInquiry, displayDate, isAccountingRole, viewTitles } from '@/components/brokerage-shared/brokerage-scripts/types';

const money = (amount: number) => `₱${Number(amount).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function MonthlyPayPage() {
  const page = useInquiryController();
  const [payments, setPayments] = useState<PaymentScheduleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const copy = viewTitles['monthly-pay'];
  const accounting = page.user ? isAccountingRole(page.user.role) : false;

  const loadPayments = useCallback(async () => {
    setLoading(true);
    try {
      setPayments(await getMonthlyPayments());
      setMessage('');
    } catch (error) {
      setMessage(apiErrorMessage(error, 'Could not load monthly payment schedules.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!page.user) return;
    let active = true;
    getMonthlyPayments()
      .then((items) => {
        if (!active) return;
        setPayments(items);
        setMessage('');
      })
      .catch((error) => {
        if (active) setMessage(apiErrorMessage(error, 'Could not load monthly payment schedules.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [page.user]);

  const counts = useMemo(() => ({
    due: payments.filter((payment) => payment.payment_status === 'pending').length,
    overdue: payments.filter((payment) => payment.payment_status === 'overdue').length,
    paid: payments.filter((payment) => payment.payment_status === 'paid').length,
  }), [payments]);

  const markPaid = async (payment: PaymentScheduleItem) => {
    const today = new Date();
    const dateValue = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const result = await Swal.fire<{ paidDate: string; reference: string; notes: string }>({
      title: 'Record installment payment',
      text: `${payment.buyer_name} · Installment ${payment.installment_number} · ${money(payment.amount)}`,
      html: `<label for="monthly-paid-date" style="display:block;text-align:left;font-size:13px">Date received</label>
        <input id="monthly-paid-date" class="swal2-input" type="date" value="${dateValue}" style="width:100%;margin:5px 0 12px">
        <label for="monthly-payment-reference" style="display:block;text-align:left;font-size:13px">Receipt / voucher reference (optional)</label>
        <input id="monthly-payment-reference" class="swal2-input" maxlength="100" placeholder="Receipt or voucher number" style="width:100%;margin:5px 0 12px">
        <label for="monthly-payment-notes" style="display:block;text-align:left;font-size:13px">Notes (optional)</label>
        <textarea id="monthly-payment-notes" class="swal2-textarea" maxlength="1000" placeholder="Payment notes" style="width:100%;margin:5px 0 0"></textarea>`,
      showCancelButton: true,
      confirmButtonText: 'Save payment',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#557d1b',
      focusConfirm: false,
      preConfirm: () => {
        const popup = Swal.getPopup();
        const paidDate = popup?.querySelector<HTMLInputElement>('#monthly-paid-date')?.value || '';
        if (!paidDate) {
          Swal.showValidationMessage('Choose the date the payment was received.');
          return;
        }
        return {
          paidDate,
          reference: popup?.querySelector<HTMLInputElement>('#monthly-payment-reference')?.value.trim() || '',
          notes: popup?.querySelector<HTMLTextAreaElement>('#monthly-payment-notes')?.value.trim() || '',
        };
      },
    });
    if (!result.isConfirmed || !result.value) return;

    try {
      await recordMonthlyPayment({
        scheduleId: payment.schedule_id,
        paidDate: result.value.paidDate,
        paymentReference: result.value.reference,
        paymentNotes: result.value.notes,
      });
      await loadPayments();
      await Swal.fire({ icon: 'success', title: 'Payment recorded', text: 'The installment is marked paid.', confirmButtonColor: '#557d1b' });
    } catch (error) {
      await Swal.fire({ icon: 'error', title: 'Could not record payment', text: apiErrorMessage(error, 'Refresh the schedule and try again.'), confirmButtonColor: '#557d1b' });
    }
  };

  if (!page.sessionReady) return <main className="workspace-loading"><span className="loading-spinner" />Checking staff sign-in…</main>;
  if (!page.user) return <LoginRedirect />;
  if (!accounting && !canCreateInquiry(page.user.role)) {
    return <main className="workspace-access-denied" role="alert">Monthly payment schedules are available to Accounting Officer, Administrator, Broker, and Sales Agent accounts.</main>;
  }

  return (
    <InquirySectionLayout
      section="monthly-pay"
      title={copy.title}
      description={copy.description}
      user={page.user}
      message={message || (accounting ? '' : page.sessionMessage)}
      loading={loading}
      onRefresh={() => void loadPayments()}
      onSignOut={() => void page.handleSignOut()}
      allowAccounting
    >
      <div className="workspace-stats payment-stats">
        <article className="workspace-stat-card"><div className="workspace-stat-top">UPCOMING / DUE</div><b>{counts.due}</b><small>Installments not yet recorded</small></article>
        <article className="workspace-stat-card payment-stat-overdue"><div className="workspace-stat-top">OVERDUE</div><b>{counts.overdue}</b><small>Past the scheduled due date</small></article>
        <article className="workspace-stat-card payment-stat-paid"><div className="workspace-stat-top">PAID</div><b>{counts.paid}</b><small>Payments recorded by accounting</small></article>
      </div>

      <section className="inquiry-table-panel monthly-payment-panel">
        <div className="inquiry-table-heading">
          <div><h2>Installment schedule</h2><p>Monthly dues come from the Contract to Sell or Contract of Sale terms saved with each reservation.</p></div>
        </div>
        <div className="inquiry-table-scroll">
          <table className="inquiry-table monthly-payment-table">
            <thead><tr><th>BUYER</th><th>PROPERTY</th><th>CONTRACT / PAYMENT</th><th>DUE DATE</th><th>AMOUNT DUE</th><th>STATUS</th><th>RECEIPT</th>{accounting && <th>ACTION</th>}</tr></thead>
            <tbody>
              {payments.map((payment) => (
                <tr key={payment.schedule_id}>
                  <td><div className="buyer-cell"><div><b>{payment.buyer_name}</b><small>{payment.email}</small><small>{payment.assigned_agent_name || 'Agent unavailable'}</small></div></div></td>
                  <td><b className="table-property-name">{payment.property_name || payment.property_title}</b><small className="table-subline">{payment.property_code}</small></td>
                  <td><b>Installment {payment.installment_number} of {payment.installment_count}</b><small className="table-subline">{payment.contract_type === 'contract_to_sell' ? 'Contract to Sell' : payment.contract_type === 'contract_of_sale' ? 'Contract of Sale' : 'Terms pending'}{payment.contract_price !== null ? ` · ${money(payment.contract_price)} total` : ''}</small></td>
                  <td>{displayDate(payment.due_date)}</td>
                  <td><b>{money(payment.amount)}</b></td>
                  <td><span className={`inquiry-status payment-status-${payment.payment_status}`}>{payment.payment_status === 'paid' ? 'Paid' : payment.payment_status === 'overdue' ? 'Overdue' : 'Due'}</span></td>
                  <td>{payment.payment_status === 'paid' ? <><b>{payment.payment_reference || 'Recorded'}</b><small className="table-subline">{payment.paid_date ? displayDate(payment.paid_date) : ''}{payment.paid_by_name ? ` · ${payment.paid_by_name}` : ''}</small></> : <span className="unassigned-label">Not recorded</span>}</td>
                  {accounting && <td>{payment.payment_status === 'paid' ? <span className="approval-status approval-approved">Complete</span> : <button type="button" className="workspace-primary-button payment-record-button" onClick={() => void markPaid(payment)}>Record payment</button>}</td>}
                </tr>
              ))}
              {!payments.length && <tr><td colSpan={accounting ? 8 : 7}><div className="inquiry-empty"><b>{loading ? 'Loading payment schedule…' : 'No monthly installments are scheduled yet.'}</b><small>When recording a reservation, enter the monthly amount, number of payments, and first due date to create the schedule.</small></div></td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </InquirySectionLayout>
  );
}
