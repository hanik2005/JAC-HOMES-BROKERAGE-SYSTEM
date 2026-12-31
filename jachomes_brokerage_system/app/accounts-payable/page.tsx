'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Swal from 'sweetalert2';
import { apiErrorMessage } from '@/api_func_js/common';
import { createAccountsPayable, getAccountsPayable, recordAccountsPayablePayment } from '@/api_func_js/payables';
import InquirySectionLayout from '@/components/brokerage-shared/inquiry-section-layout';
import LoginRedirect from '@/components/brokerage-shared/login-redirect';
import useInquiryController from '@/components/brokerage-shared/brokerage-scripts/use-inquiry-controller';
import { displayDate, isAccountingRole, type AccountsPayableItem, viewTitles } from '@/components/brokerage-shared/brokerage-scripts/types';
import TablePagination, { useTablePagination } from '@/components/brokerage-shared/table-pagination';

const money = (amount: number) => `₱${Number(amount).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function AccountsPayablePage() {
  const page = useInquiryController();
  const [payables, setPayables] = useState<AccountsPayableItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const accounting = page.user ? isAccountingRole(page.user.role) : false;
  const copy = viewTitles['accounts-payable'];
  const { page: currentPage, pageCount, pageItems, pageSize, setPage } = useTablePagination(payables);

  const loadPayables = useCallback(async () => {
    setLoading(true);
    try {
      setPayables(await getAccountsPayable());
      setMessage('');
    } catch (error) {
      setMessage(apiErrorMessage(error, 'Could not load accounts payable records.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!accounting) return;
    let active = true;
    getAccountsPayable()
      .then((items) => {
        if (!active) return;
        setPayables(items);
        setMessage('');
      })
      .catch((error) => {
        if (active) setMessage(apiErrorMessage(error, 'Could not load accounts payable records.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [accounting]);

  const totals = useMemo(() => ({
    outstanding: payables.reduce((sum, payable) => sum + Number(payable.balance_due), 0),
    overdueCount: payables.filter((payable) => payable.payable_status === 'overdue').length,
    paid: payables.reduce((sum, payable) => sum + Number(payable.amount_paid), 0),
  }), [payables]);

  const addPayable = async () => {
    const result = await Swal.fire<{
      payeeType: AccountsPayableItem['payee_type'];
      payeeName: string;
      propertyReference: string;
      description: string;
      amountDue: string;
      dueDate: string;
    }>({
      title: 'Add accounts payable',
      html: `<label for="payable-type" style="display:block;text-align:left;font-size:13px">Payee type</label>
        <select id="payable-type" class="swal2-select" style="display:flex;width:100%;margin:5px 0 12px"><option value="seller">Seller</option><option value="developer">Developer</option><option value="vendor">Vendor</option><option value="agent">Agent</option><option value="other">Other</option></select>
        <label for="payable-name" style="display:block;text-align:left;font-size:13px">Payee name</label>
        <input id="payable-name" class="swal2-input" maxlength="255" placeholder="Seller or recipient name" style="width:100%;margin:5px 0 12px">
        <label for="payable-property" style="display:block;text-align:left;font-size:13px">Property / transaction reference (optional)</label>
        <input id="payable-property" class="swal2-input" maxlength="255" placeholder="Property name or transaction number" style="width:100%;margin:5px 0 12px">
        <label for="payable-description" style="display:block;text-align:left;font-size:13px">What is owed</label>
        <textarea id="payable-description" class="swal2-textarea" maxlength="1500" placeholder="Sale proceeds, seller remittance, or other payable" style="width:100%;margin:5px 0 12px"></textarea>
        <label for="payable-amount" style="display:block;text-align:left;font-size:13px">Amount due</label>
        <input id="payable-amount" class="swal2-input" type="number" min="0.01" step="0.01" style="width:100%;margin:5px 0 12px">
        <label for="payable-due-date" style="display:block;text-align:left;font-size:13px">Due date</label>
        <input id="payable-due-date" class="swal2-input" type="date" style="width:100%;margin:5px 0 0">`,
      showCancelButton: true,
      confirmButtonText: 'Save payable',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#557d1b',
      focusConfirm: false,
      preConfirm: () => {
        const popup = Swal.getPopup();
        const payeeType = popup?.querySelector<HTMLSelectElement>('#payable-type')?.value as AccountsPayableItem['payee_type'] | undefined;
        const payeeName = popup?.querySelector<HTMLInputElement>('#payable-name')?.value.trim() || '';
        const propertyReference = popup?.querySelector<HTMLInputElement>('#payable-property')?.value.trim() || '';
        const description = popup?.querySelector<HTMLTextAreaElement>('#payable-description')?.value.trim() || '';
        const amountDue = popup?.querySelector<HTMLInputElement>('#payable-amount')?.value || '';
        const dueDate = popup?.querySelector<HTMLInputElement>('#payable-due-date')?.value || '';
        if (!payeeName || !description || !amountDue || Number(amountDue) <= 0 || !dueDate) {
          Swal.showValidationMessage('Enter the payee, description, amount due, and due date.');
          return;
        }
        return { payeeType: payeeType || 'other', payeeName, propertyReference, description, amountDue, dueDate };
      },
    });
    if (!result.isConfirmed || !result.value) return;

    try {
      await createAccountsPayable(result.value);
      await loadPayables();
      await Swal.fire({ icon: 'success', title: 'Payable saved', text: 'The amount owed is now tracked in Accounts Payable.', confirmButtonColor: '#557d1b' });
    } catch (error) {
      await Swal.fire({ icon: 'error', title: 'Could not save payable', text: apiErrorMessage(error, 'Check the details and try again.'), confirmButtonColor: '#557d1b' });
    }
  };

  const recordPayment = async (payable: AccountsPayableItem) => {
    const today = new Date();
    const dateValue = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const balance = Number(payable.balance_due);
    const result = await Swal.fire<{ amountPaid: string; paidDate: string; reference: string; notes: string }>({
      title: 'Record payable payment',
      text: `${payable.payee_name} · Remaining balance ${money(balance)}`,
      html: `<label for="payable-payment-amount" style="display:block;text-align:left;font-size:13px">Amount paid</label>
        <input id="payable-payment-amount" class="swal2-input" type="number" min="0.01" max="${balance.toFixed(2)}" step="0.01" value="${balance.toFixed(2)}" style="width:100%;margin:5px 0 12px">
        <label for="payable-payment-date" style="display:block;text-align:left;font-size:13px">Payment date</label>
        <input id="payable-payment-date" class="swal2-input" type="date" value="${dateValue}" style="width:100%;margin:5px 0 12px">
        <label for="payable-payment-reference" style="display:block;text-align:left;font-size:13px">Voucher / transfer reference (optional)</label>
        <input id="payable-payment-reference" class="swal2-input" maxlength="100" placeholder="Voucher or transfer number" style="width:100%;margin:5px 0 12px">
        <label for="payable-payment-notes" style="display:block;text-align:left;font-size:13px">Notes (optional)</label>
        <textarea id="payable-payment-notes" class="swal2-textarea" maxlength="1000" placeholder="Payment notes" style="width:100%;margin:5px 0 0"></textarea>`,
      showCancelButton: true,
      confirmButtonText: 'Save payment',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#557d1b',
      focusConfirm: false,
      preConfirm: () => {
        const popup = Swal.getPopup();
        const amountPaid = popup?.querySelector<HTMLInputElement>('#payable-payment-amount')?.value || '';
        const paidDate = popup?.querySelector<HTMLInputElement>('#payable-payment-date')?.value || '';
        if (!amountPaid || Number(amountPaid) <= 0 || Number(amountPaid) > balance || !paidDate) {
          Swal.showValidationMessage('Enter a valid payment amount up to the remaining balance and choose a date.');
          return;
        }
        return {
          amountPaid,
          paidDate,
          reference: popup?.querySelector<HTMLInputElement>('#payable-payment-reference')?.value.trim() || '',
          notes: popup?.querySelector<HTMLTextAreaElement>('#payable-payment-notes')?.value.trim() || '',
        };
      },
    });
    if (!result.isConfirmed || !result.value) return;

    try {
      await recordAccountsPayablePayment({
        payableId: payable.payable_id,
        amountPaid: result.value.amountPaid,
        paidDate: result.value.paidDate,
        paymentReference: result.value.reference,
        paymentNotes: result.value.notes,
      });
      await loadPayables();
      await Swal.fire({ icon: 'success', title: 'Payment saved', text: 'The payable balance has been updated.', confirmButtonColor: '#557d1b' });
    } catch (error) {
      await Swal.fire({ icon: 'error', title: 'Could not record payment', text: apiErrorMessage(error, 'Refresh Accounts Payable and try again.'), confirmButtonColor: '#557d1b' });
    }
  };

  if (!page.sessionReady) return <main className="workspace-loading"><span className="loading-spinner" />Checking staff sign-in…</main>;
  if (!page.user) return <LoginRedirect />;
  if (!accounting) return <main className="workspace-access-denied" role="alert">Accounts Payable is available to Accounting Officer accounts.</main>;

  return (
    <InquirySectionLayout
      section="accounts-payable"
      title={copy.title}
      description={copy.description}
      user={page.user}
      message={message}
      loading={loading}
      onRefresh={() => void loadPayables()}
      onSignOut={() => void page.handleSignOut()}
      allowAccounting
    >
      <div className="workspace-stats payment-stats">
        <article className="workspace-stat-card"><div className="workspace-stat-top">BALANCE OWED</div><b>{money(totals.outstanding)}</b><small>Open seller and vendor payables</small></article>
        <article className="workspace-stat-card payment-stat-overdue"><div className="workspace-stat-top">OVERDUE PAYABLES</div><b>{totals.overdueCount}</b><small>Past their due date</small></article>
        <article className="workspace-stat-card payment-stat-paid"><div className="workspace-stat-top">PAYMENTS RECORDED</div><b>{money(totals.paid)}</b><small>Paid against payable records</small></article>
      </div>

      <section className="inquiry-table-panel monthly-payment-panel">
        <div className="inquiry-table-heading">
          <div><h2>Amounts JAC Homes owes</h2><p>Use this ledger for seller or developer remittances and other obligations. Buyer installments remain under Payment Schedules.</p></div>
          <button className="workspace-primary-button" type="button" onClick={() => void addPayable()}>+ Add payable</button>
        </div>
        <div className="inquiry-table-scroll">
          <table className="inquiry-table monthly-payment-table">
            <thead><tr><th>PAYEE</th><th>PROPERTY / REFERENCE</th><th>DESCRIPTION</th><th>DUE DATE</th><th>AMOUNT DUE</th><th>PAID</th><th>BALANCE</th><th>STATUS</th><th>LATEST VOUCHER</th><th>ACTION</th></tr></thead>
            <tbody>
              {pageItems.map((payable) => (
                <tr key={payable.payable_id}>
                  <td><b>{payable.payee_name}</b><small className="table-subline">{payable.payee_type}</small></td>
                  <td>{payable.property_reference || '—'}</td>
                  <td>{payable.description}</td>
                  <td>{displayDate(payable.due_date)}</td>
                  <td><b>{money(payable.amount_due)}</b></td>
                  <td>{money(payable.amount_paid)}</td>
                  <td><b>{money(payable.balance_due)}</b></td>
                  <td><span className={`inquiry-status payment-status-${payable.payable_status}`}>{payable.payable_status === 'paid' ? 'Paid' : payable.payable_status === 'partial' ? 'Partly paid' : payable.payable_status === 'overdue' ? 'Overdue' : 'Due'}</span></td>
                  <td>{payable.latest_paid_date ? <><b>{payable.latest_payment_reference || 'Recorded'}</b><small className="table-subline">{displayDate(payable.latest_paid_date)}{payable.paid_by_name ? ` · ${payable.paid_by_name}` : ''}</small></> : <span className="unassigned-label">Not recorded</span>}</td>
                  <td>{payable.payable_status === 'paid' ? <span className="approval-status approval-approved">Complete</span> : <button type="button" className="workspace-primary-button payment-record-button" onClick={() => void recordPayment(payable)}>Record payment</button>}</td>
                </tr>
              ))}
              {!payables.length && <tr><td colSpan={10}><div className="inquiry-empty"><b>{loading ? 'Loading accounts payable…' : 'No payable records yet.'}</b><small>Add a seller, developer, or vendor obligation when JAC Homes has an agreed amount and due date to pay.</small></div></td></tr>}
            </tbody>
          </table>
        </div>
        <TablePagination itemCount={payables.length} page={currentPage} pageCount={pageCount} pageSize={pageSize} onPageChange={setPage} />
      </section>
    </InquirySectionLayout>
  );
}
