'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiErrorMessage } from '@/api_func_js/common';
import { getPaymentSchedules } from '@/api_func_js/inquiry';
import { getAccountsPayable } from '@/api_func_js/payables';
import InquirySectionLayout from '@/components/brokerage-shared/inquiry-section-layout';
import LoginRedirect from '@/components/brokerage-shared/login-redirect';
import useInquiryController from '@/components/brokerage-shared/brokerage-scripts/use-inquiry-controller';
import { displayDate, isAccountingRole, type AccountsPayableItem, type PaymentScheduleItem, viewTitles } from '@/components/brokerage-shared/brokerage-scripts/types';
import TablePagination, { useTablePagination } from '@/components/brokerage-shared/table-pagination';

const money = (amount: number) => `₱${Number(amount).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function AccountingDashboardPage() {
  const page = useInquiryController();
  const [payments, setPayments] = useState<PaymentScheduleItem[]>([]);
  const [payables, setPayables] = useState<AccountsPayableItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const accounting = page.user ? isAccountingRole(page.user.role) : false;
  const copy = viewTitles.dashboard;

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [paymentRows, payableRows] = await Promise.all([getPaymentSchedules(), getAccountsPayable()]);
      setPayments(paymentRows);
      setPayables(payableRows);
      setMessage('');
    } catch (error) {
      setMessage(apiErrorMessage(error, 'Could not load accounting activity.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!accounting) return;
    let active = true;
    Promise.all([getPaymentSchedules(), getAccountsPayable()])
      .then(([paymentRows, payableRows]) => {
        if (!active) return;
        setPayments(paymentRows);
        setPayables(payableRows);
        setMessage('');
      })
      .catch((error) => {
        if (active) setMessage(apiErrorMessage(error, 'Could not load accounting activity.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [accounting]);

  const summary = useMemo(() => {
    const unpaid = payments.filter((payment) => payment.payment_status !== 'paid');
    const overdue = payments.filter((payment) => payment.payment_status === 'overdue');
    return {
      receivableBalance: unpaid.reduce((total, payment) => total + Number(payment.balance_due), 0),
      overdueInstallments: overdue.length,
      collected: payments.reduce((total, payment) => total + Number(payment.amount_paid), 0),
      payableBalance: payables.reduce((total, payable) => total + Number(payable.balance_due), 0),
      upcoming: unpaid.slice().sort((a, b) => a.due_date.localeCompare(b.due_date)),
    };
  }, [payments, payables]);
  const { page: currentPage, pageCount, pageItems, pageSize, setPage } = useTablePagination(summary.upcoming);

  if (!page.sessionReady) return <main className="workspace-loading"><span className="loading-spinner" />Checking staff sign-in…</main>;
  if (!page.user) return <LoginRedirect />;
  if (!accounting) return <main className="workspace-access-denied" role="alert">The accounting dashboard is available to Accounting Officer accounts.</main>;

  return (
    <InquirySectionLayout
      section="dashboard"
      title={copy.title}
      description={copy.description}
      user={page.user}
      message={message}
      loading={loading}
      onRefresh={() => void loadDashboard()}
      onSignOut={() => void page.handleSignOut()}
      allowAccounting
    >
      <div className="workspace-stats finance-dashboard-stats">
        <article className="workspace-stat-card"><div className="workspace-stat-top">BUYER RECEIVABLES</div><b>{money(summary.receivableBalance)}</b><small>Remaining contract installments</small></article>
        <article className="workspace-stat-card payment-stat-overdue"><div className="workspace-stat-top">OVERDUE INSTALLMENTS</div><b>{summary.overdueInstallments}</b><small>Past contract due dates</small></article>
        <article className="workspace-stat-card payment-stat-paid"><div className="workspace-stat-top">PAYMENTS RECEIVED</div><b>{money(summary.collected)}</b><small>Recorded buyer receipts</small></article>
        <article className="workspace-stat-card"><div className="workspace-stat-top">ACCOUNTS PAYABLE</div><b>{money(summary.payableBalance)}</b><small>Remaining seller and vendor obligations</small></article>
      </div>

      <section className="inquiry-table-panel monthly-payment-panel">
        <div className="inquiry-table-heading">
          <div><h2>Upcoming buyer installments</h2><p>Contract due dates and remaining balances. Open Payment Schedules to record a full or partial receipt.</p></div>
          <Link className="workspace-primary-button" href="/monthly-pay">Open payment schedules</Link>
        </div>
        <div className="inquiry-table-scroll">
          <table className="inquiry-table monthly-payment-table">
            <thead><tr><th>BUYER</th><th>PROPERTY</th><th>INSTALLMENT</th><th>DUE DATE</th><th>REMAINING</th><th>STATUS</th></tr></thead>
            <tbody>
              {pageItems.map((payment) => (
                <tr key={payment.schedule_id}>
                  <td><b>{payment.buyer_name}</b><small className="table-subline">{payment.email}</small></td>
                  <td><b className="table-property-name">{payment.property_name || payment.property_title}</b><small className="table-subline">{payment.property_code}</small></td>
                  <td>Installment {payment.installment_number} of {payment.installment_count}</td>
                  <td>{displayDate(payment.due_date)}</td>
                  <td><b>{money(payment.balance_due)}</b></td>
                  <td><span className={`inquiry-status payment-status-${payment.payment_status}`}>{payment.payment_status === 'overdue' ? 'Overdue' : payment.payment_status === 'partial' ? 'Partly paid' : 'Due'}</span></td>
                </tr>
              ))}
              {!summary.upcoming.length && <tr><td colSpan={6}><div className="inquiry-empty"><b>{loading ? 'Loading accounting activity…' : 'No upcoming buyer installments.'}</b><small>Schedules appear after contract installment terms are added to a reservation.</small></div></td></tr>}
            </tbody>
          </table>
        </div>
        <TablePagination itemCount={summary.upcoming.length} page={currentPage} pageCount={pageCount} pageSize={pageSize} onPageChange={setPage} />
      </section>
      <p className="accounting-dashboard-note"><Link href="/accounts-payable">Open Accounts Payable</Link> to record amounts JAC Homes owes to sellers, developers, or vendors.</p>
    </InquirySectionLayout>
  );
}
