'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Swal from 'sweetalert2';
import { apiErrorMessage } from '@/api_func_js/common';
import { getPaymentSchedules, recordInstallmentPayment } from '@/api_func_js/inquiry';
import InquirySectionLayout from '@/components/brokerage-shared/inquiry-section-layout';
import LoginRedirect from '@/components/brokerage-shared/login-redirect';
import useInquiryController from '@/components/brokerage-shared/brokerage-scripts/use-inquiry-controller';
import type { PaymentScheduleItem } from '@/components/brokerage-shared/brokerage-scripts/types';
import { canCreateInquiry, displayDate, isAccountingRole, viewTitles } from '@/components/brokerage-shared/brokerage-scripts/types';
import TablePagination, { useTablePagination } from '@/components/brokerage-shared/table-pagination';

const money = (amount: number) => `₱${Number(amount).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function PaymentSchedulesPage() {
  const page = useInquiryController();
  const [payments, setPayments] = useState<PaymentScheduleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const copy = viewTitles['monthly-pay'];
  const accounting = page.user ? isAccountingRole(page.user.role) : false;
  const { page: currentPage, pageCount, pageItems, pageSize, setPage } = useTablePagination(payments);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    try {
      setPayments(await getPaymentSchedules());
      setMessage('');
    } catch (error) {
      setMessage(apiErrorMessage(error, 'Could not load contract payment schedules.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!page.user) return;
    let active = true;
    getPaymentSchedules()
      .then((items) => {
        if (!active) return;
        setPayments(items);
        setMessage('');
      })
      .catch((error) => {
        if (active) setMessage(apiErrorMessage(error, 'Could not load contract payment schedules.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [page.user]);

  const counts = useMemo(() => ({
    open: payments.filter((payment) => payment.payment_status === 'pending' || payment.payment_status === 'partial').length,
    overdue: payments.filter((payment) => payment.payment_status === 'overdue').length,
    paid: payments.filter((payment) => payment.payment_status === 'paid').length,
  }), [payments]);

  const recordPayment = async (payment: PaymentScheduleItem) => {
    const today = new Date();
    const dateValue = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const balance = Number(payment.balance_due);
    const result = await Swal.fire<{ amountReceived: string; paidDate: string; reference: string; notes: string }>({
      title: 'Record installment payment',
      text: `${payment.buyer_name} · Installment ${payment.installment_number} · Balance ${money(balance)}`,
      html: `<label for="installment-amount-received" style="display:block;text-align:left;font-size:13px">Amount received</label>
        <input id="installment-amount-received" class="swal2-input" type="number" min="0.01" max="${balance.toFixed(2)}" step="0.01" value="${balance.toFixed(2)}" style="width:100%;margin:5px 0 12px">
        <label for="installment-paid-date" style="display:block;text-align:left;font-size:13px">Date received</label>
        <input id="installment-paid-date" class="swal2-input" type="date" value="${dateValue}" style="width:100%;margin:5px 0 12px">
        <label for="installment-payment-reference" style="display:block;text-align:left;font-size:13px">Receipt / voucher reference (optional)</label>
        <input id="installment-payment-reference" class="swal2-input" maxlength="100" placeholder="Receipt or voucher number" style="width:100%;margin:5px 0 12px">
        <label for="installment-payment-notes" style="display:block;text-align:left;font-size:13px">Notes (optional)</label>
        <textarea id="installment-payment-notes" class="swal2-textarea" maxlength="1000" placeholder="Payment notes" style="width:100%;margin:5px 0 0"></textarea>`,
      showCancelButton: true,
      confirmButtonText: 'Save payment',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#557d1b',
      focusConfirm: false,
      preConfirm: () => {
        const popup = Swal.getPopup();
        const amountReceived = popup?.querySelector<HTMLInputElement>('#installment-amount-received')?.value || '';
        const paidDate = popup?.querySelector<HTMLInputElement>('#installment-paid-date')?.value || '';
        if (!amountReceived || Number(amountReceived) <= 0 || Number(amountReceived) > balance) {
          Swal.showValidationMessage('Enter an amount from PHP 0.01 up to the remaining balance.');
          return;
        }
        if (!paidDate) {
          Swal.showValidationMessage('Choose the date the payment was received.');
          return;
        }
        return {
          amountReceived,
          paidDate,
          reference: popup?.querySelector<HTMLInputElement>('#installment-payment-reference')?.value.trim() || '',
          notes: popup?.querySelector<HTMLTextAreaElement>('#installment-payment-notes')?.value.trim() || '',
        };
      },
    });
    if (!result.isConfirmed || !result.value) return;

    try {
      await recordInstallmentPayment({
        scheduleId: payment.schedule_id,
        amountReceived: result.value.amountReceived,
        paidDate: result.value.paidDate,
        paymentReference: result.value.reference,
        paymentNotes: result.value.notes,
      });
      await loadPayments();
      const isPartial = Number(result.value.amountReceived) < balance;
      await Swal.fire({
        icon: 'success',
        title: 'Payment recorded',
        text: isPartial ? 'The payment was applied and an installment balance remains.' : 'The installment is fully paid.',
        confirmButtonColor: '#557d1b',
      });
    } catch (error) {
      await Swal.fire({ icon: 'error', title: 'Could not record payment', text: apiErrorMessage(error, 'Refresh the schedule and try again.'), confirmButtonColor: '#557d1b' });
    }
  };

  if (!page.sessionReady) return <main className="workspace-loading"><span className="loading-spinner" />Checking staff sign-in…</main>;
  if (!page.user) return <LoginRedirect />;
  if (!accounting && !canCreateInquiry(page.user.role)) {
    return <main className="workspace-access-denied" role="alert">Payment schedules are available to Accounting Officer, Administrator, Broker, and Sales Agent accounts.</main>;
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
        <article className="workspace-stat-card"><div className="workspace-stat-top">OPEN INSTALLMENTS</div><b>{counts.open}</b><small>Due or partly paid</small></article>
        <article className="workspace-stat-card payment-stat-overdue"><div className="workspace-stat-top">OVERDUE</div><b>{counts.overdue}</b><small>Past their contract due date</small></article>
        <article className="workspace-stat-card payment-stat-paid"><div className="workspace-stat-top">PAID</div><b>{counts.paid}</b><small>Fully paid installments</small></article>
      </div>

      <section className="inquiry-table-panel monthly-payment-panel">
        <div className="inquiry-table-heading">
          <div><h2>Buyer receivables by contract schedule</h2><p>Due dates follow each reservation’s Contract to Sell or Contract of Sale terms. Record full or partial amounts received.</p></div>
        </div>
        <div className="inquiry-table-scroll">
          <table className="inquiry-table monthly-payment-table">
            <thead><tr><th>BUYER</th><th>PROPERTY</th><th>CONTRACT / INSTALLMENT</th><th>DUE DATE</th><th>INSTALLMENT</th><th>PAID</th><th>BALANCE</th><th>STATUS</th><th>LATEST RECEIPT</th>{accounting && <th>ACTION</th>}</tr></thead>
            <tbody>
              {pageItems.map((payment) => (
                <tr key={payment.schedule_id}>
                  <td><div className="buyer-cell"><div><b>{payment.buyer_name}</b><small>{payment.email}</small><small>{payment.assigned_agent_name || 'Agent unavailable'}</small></div></div></td>
                  <td><b className="table-property-name">{payment.property_name || payment.property_title}</b><small className="table-subline">{payment.property_code}</small></td>
                  <td><b>Installment {payment.installment_number} of {payment.installment_count}</b><small className="table-subline">{payment.contract_type === 'contract_to_sell' ? 'Contract to Sell' : payment.contract_type === 'contract_of_sale' ? 'Contract of Sale' : 'Terms pending'} · {payment.payment_frequency === 'twice_monthly' ? 'Twice monthly' : payment.payment_frequency === 'biweekly' ? 'Every 2 weeks' : payment.payment_frequency === 'weekly' ? 'Weekly' : 'Monthly'}{payment.contract_price !== null ? ` · ${money(payment.contract_price)} total` : ''}</small></td>
                  <td>{displayDate(payment.due_date)}</td>
                  <td><b>{money(payment.amount)}</b></td>
                  <td>{money(payment.amount_paid)}</td>
                  <td><b>{money(payment.balance_due)}</b></td>
                  <td><span className={`inquiry-status payment-status-${payment.payment_status}`}>{payment.payment_status === 'paid' ? 'Paid' : payment.payment_status === 'overdue' ? 'Overdue' : payment.payment_status === 'partial' ? 'Partly paid' : 'Due'}</span></td>
                  <td>{payment.paid_date ? <><b>{payment.payment_reference || 'Recorded'}</b><small className="table-subline">{displayDate(payment.paid_date)}{payment.paid_by_name ? ` · ${payment.paid_by_name}` : ''}</small></> : <span className="unassigned-label">Not recorded</span>}</td>
                  {accounting && <td>{payment.payment_status === 'paid' ? <span className="approval-status approval-approved">Complete</span> : <button type="button" className="workspace-primary-button payment-record-button" onClick={() => void recordPayment(payment)}>Record payment</button>}</td>}
                </tr>
              ))}
              {!payments.length && <tr><td colSpan={accounting ? 10 : 9}><div className="inquiry-empty"><b>{loading ? 'Loading payment schedule…' : 'No contract installments are scheduled yet.'}</b><small>Enter the installment amount, frequency, count, and first due date from the agreed contract terms when recording a reservation.</small></div></td></tr>}
            </tbody>
          </table>
        </div>
        <TablePagination itemCount={payments.length} page={currentPage} pageCount={pageCount} pageSize={pageSize} onPageChange={setPage} />
      </section>
    </InquirySectionLayout>
  );
}
