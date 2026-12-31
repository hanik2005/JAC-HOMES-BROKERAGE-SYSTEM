'use client';

import Link from 'next/link';
import useInquiryController from '@/components/brokerage-shared/brokerage-scripts/use-inquiry-controller';
import InquirySectionLayout from '@/components/brokerage-shared/inquiry-section-layout';
import InquirySummary from '@/components/brokerage-shared/inquiry-summary';
import InquiryDialogHost from '@/components/brokerage-shared/inquiry-dialog-host';
import LoginRedirect from '@/components/brokerage-shared/login-redirect';
import { displayDate, isBrokerRole, viewTitles } from '@/components/brokerage-shared/brokerage-scripts/types';

export default function OverviewPage() {
  const page = useInquiryController();
  const copy = viewTitles.overview;

  if (!page.sessionReady) {
    return <main className="workspace-loading"><span className="loading-spinner" />Checking staff sign-in…</main>;
  }
  if (!page.user) {
    return <LoginRedirect />;
  }

  const approvedInquiries = page.inquiries.filter((inquiry) => inquiry.approval_status === 'approved');
  const approvedBuyerInquiries = approvedInquiries.filter((inquiry) => inquiry.inquiry_kind === 'buyer');
  const pendingReviewCount = page.inquiries.filter((inquiry) => inquiry.approval_status === 'pending_review').length;
  const newCount = approvedBuyerInquiries.filter((inquiry) => inquiry.inquiry_status === 'new').length;
  const recentInquiries = page.filteredInquiries.filter((inquiry) => inquiry.approval_status === 'approved').slice(0, 5);

  return (
    <InquirySectionLayout
      section="overview"
      title={copy.title}
      description={copy.description}
      user={page.user}
      agents={page.agents}
      message={page.sessionMessage}
      loading={page.loadingInquiries}
      onRefresh={() => void page.loadInquiries()}
      onSignOut={() => void page.handleSignOut()}
    >
      <InquirySummary inquiries={approvedInquiries} />
      <div className="overview-dashboard-grid">
        <section className="overview-attention-card">
          <div className="section-card-heading">
            <div><span className="workspace-eyebrow">TODAY’S ATTENTION</span><h2>Next actions for the team</h2></div>
            <span className="overview-heading-mark" aria-hidden="true">✓</span>
          </div>
          <ul className="overview-action-list">
            {isBrokerRole(page.user.role) && <li><span className="overview-action-number">{pendingReviewCount}</span><div><b>Review new inquiries</b><small>Approve or reject buyer and seller leads.</small></div><Link href="/approvals">Review</Link></li>}
            <li><span className="overview-action-number">{newCount}</span><div><b>Review new buyer leads</b><small>Open a lead and reserve a property when the buyer is ready.</small></div><Link href="/inquiries">Open</Link></li>
            <li><span className="overview-action-number">→</span><div><b>Record a reservation</b><small>Reserve an available property for a buyer.</small></div><Link href="/reservations">Open</Link></li>
            <li><span className="overview-action-number">₱</span><div><b>Payment schedules</b><small>Open contract-based buyer installments.</small></div><Link href="/monthly-pay">Open</Link></li>
          </ul>
        </section>

        <section className="overview-recent-card">
          <div className="section-card-heading">
            <div><span className="workspace-eyebrow">RECENT ACTIVITY</span><h2>Latest brokerage leads</h2></div>
            <Link className="overview-see-all" href="/inquiries">See new inquiries →</Link>
          </div>
          {recentInquiries.length ? (
            <ul className="overview-recent-list">
              {recentInquiries.map((inquiry) => (
                <li key={inquiry.client_inquiry_id}>
                  <span className="overview-recent-initials">{inquiry.buyer_name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span>
                  <div className="overview-recent-copy"><b>{inquiry.buyer_name}</b><span>{inquiry.inquiry_kind === 'seller' ? inquiry.seller_properties[0]?.property_name || inquiry.seller_properties[0]?.property_type || inquiry.seller_property_type || 'Property offered for sale' : inquiry.property_name || inquiry.inquiry_type || 'General inquiry'}{inquiry.inquiry_kind === 'seller' && inquiry.seller_properties.length > 1 ? ` + ${inquiry.seller_properties.length - 1} more` : ''}</span></div>
                  <time>{displayDate(inquiry.inquiry_date)}</time>
                  <button className="overview-open-button" type="button" onClick={() => page.setSelectedInquiry(inquiry)}>Review</button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="overview-no-activity"><b>No leads to show yet</b><span>New buyer and seller leads will appear here.</span></div>
          )}
        </section>
      </div>
      <InquiryDialogHost controller={page} />
    </InquirySectionLayout>
  );
}
