'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiErrorMessage } from '@/api_func_js/common';
import { getMonthlyPayments } from '@/api_func_js/inquiry';
import InquirySectionLayout from '@/components/brokerage-shared/inquiry-section-layout';
import LoginRedirect from '@/components/brokerage-shared/login-redirect';
import useInquiryController from '@/components/brokerage-shared/brokerage-scripts/use-inquiry-controller';
import { displayDate, isAccountingRole, type PaymentScheduleItem, viewTitles } from '@/components/brokerage-shared/brokerage-scripts/types';

const money = (amount: number) => `₱${Number(amount).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function AccountingDashboardPage() {
  const page = useInquiryController();
  const [payments, setPayments] = useState<PaymentScheduleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const accounting = page.user ? isAccountingRole(page.user.role) : false;
  const copy = viewTitles.dashboard;

  const loadPayments = useCallback(async () => {
    setLoading(true);
    try {
      setPayments(await getMonthlyPayments());
      setMessage('');
    } catch (error) {
      setMessage(apiErrorMessage(error, 'Could not load payment activity.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!accounting) return;
    let active = true;
    getMonthlyPayments()
      .then((items) => {
        if (!active) return;
        setPayments(items);
        setMessage('');
      })
      .catch((error) => {
        if (active) setMessage(apiErrorMessage(error, 'Could not load payment activity.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [accounting]);

  const summary = useMemo(() => {
    const unpaid = payments.filter((payment) => payment.payment_status !== 'paid');
    const overdue = payments.filter((payment) => payment.payment_status === 'overdue');
    const paid = payments.filter((payment) => payment.payment_status === 'paid');
    return {
      outstanding: unpaid.reduce((total, payment) => total + Number(payment.amount), 0),
      overdueCount: overdue.length,
      collected: paid.reduce((total, payment) => total + Number(payment.amount), 0),
      upcoming: unpaid.slice().sort((a, b) => a.due_date.localeCompare(b.due_date)).slice(0, 6),
    };
  }, [payments]);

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
      onRefresh={() => void loadPayments()}
      onSignOut={() => void page.handleSignOut()}
      allowAccounting
    >
      <div className="workspace-stats payment-stats">
        <article className="workspace-stat-card"><div className="workspace-stat-top">OUTSTANDING</div><b>{money(summary.outstanding)}</b><small>Unpaid scheduled installments</small></article>
        <article className="workspace-stat-card payment-stat-overdue"><div className="workspace-stat-top">OVERDUE INSTALLMENTS</div><b>{summary.overdueCount}</b><small>Past their scheduled due date</small></article>
        <article className="workspace-stat-card payment-stat-paid"><div className="workspace-stat-top">PAYMENTS RECORDED</div><b>{money(summary.collected)}</b><small>Total installments marked paid</small></article>
      </div>

      <section className="inquiry-table-panel monthly-payment-panel">
        <div className="inquiry-table-heading">
          <div><h2>Upcoming installments</h2><p>Review the next scheduled buyer payments and open Monthly Pay to record received amounts.</p></div>
          <Link className="workspace-primary-button" href="/monthly-pay">Open monthly pay</Link>
        </div>
        <div className="inquiry-table-scroll">
          <table className="inquiry-table monthly-payment-table">
            <thead><tr><th>BUYER</th><th>PROPERTY</th><th>INSTALLMENT</th><th>DUE DATE</th><th>AMOUNT DUE</th><th>STATUS</th></tr></thead>
            <tbody>
              {summary.upcoming.map((payment) => (
                <tr key={payment.schedule_id}>
                  <td><b>{payment.buyer_name}</b><small className="table-subline">{payment.email}</small></td>
                  <td><b className="table-property-name">{payment.property_name || payment.property_title}</b><small className="table-subline">{payment.property_code}</small></td>
                  <td>Installment {payment.installment_number} of {payment.installment_count}</td>
                  <td>{displayDate(payment.due_date)}</td>
                  <td><b>{money(payment.amount)}</b></td>
                  <td><span className={`inquiry-status payment-status-${payment.payment_status}`}>{payment.payment_status === 'overdue' ? 'Overdue' : 'Due'}</span></td>
                </tr>
              ))}
              {!summary.upcoming.length && <tr><td colSpan={6}><div className="inquiry-empty"><b>{loading ? 'Loading payment activity…' : 'No upcoming installments.'}</b><small>Payment schedules appear here after a reservation includes monthly payment terms.</small></div></td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </InquirySectionLayout>
  );
}
