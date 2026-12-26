'use client';

import Link from 'next/link';
import useInquiryController from '@/components/inquiry-shared/use-inquiry-controller';
import InquirySectionLayout from '@/components/inquiry-shared/inquiry-section-layout';
import InquirySummary from '@/components/inquiry-shared/inquiry-summary';
import InquiryDialogHost from '@/components/inquiry-shared/inquiry-dialog-host';
import LoginRedirect from '@/components/inquiry-shared/login-redirect';
import { displayDate, viewTitles } from '@/components/inquiry-shared/types';

export default function OverviewPage() {
  const page = useInquiryController();
  const copy = viewTitles.overview;

  if (!page.sessionReady) {
    return <main className="workspace-loading"><span className="loading-spinner" />Checking staff sign-in…</main>;
  }
  if (!page.user) {
    return <LoginRedirect />;
  }

  const newCount = page.inquiries.filter((inquiry) => inquiry.inquiry_status === 'new').length;
  const followupCount = page.inquiries.filter((inquiry) => inquiry.inquiry_status === 'contacted').length;
  const viewingsCount = page.inquiries.filter((inquiry) => ['viewing_requested', 'viewing_scheduled'].includes(inquiry.inquiry_status)).length;
  const recentInquiries = [...page.filteredInquiries].slice(0, 5);

  return (
    <InquirySectionLayout
      section="overview"
      title={copy.title}
      description={copy.description}
      user={page.user}
      message={page.sessionMessage}
      loading={page.loadingInquiries}
      onRefresh={() => void page.loadInquiries()}
      onSignOut={() => void page.handleSignOut()}
    >
      <InquirySummary inquiries={page.inquiries} />
      <div className="overview-dashboard-grid">
        <section className="overview-attention-card">
          <div className="section-card-heading">
            <div><span className="workspace-eyebrow">TODAY’S ATTENTION</span><h2>Next actions for the team</h2></div>
            <span className="overview-heading-mark" aria-hidden="true">✓</span>
          </div>
          <ul className="overview-action-list">
            <li><span className="overview-action-number">{newCount}</span><div><b>Contact new buyers</b><small>Reply to buyers who have just sent an inquiry.</small></div><Link href="/inquiries">Open</Link></li>
            <li><span className="overview-action-number">{followupCount}</span><div><b>Continue agent follow-up</b><small>Check in with buyers already contacted.</small></div><Link href="/followup">Open</Link></li>
            <li><span className="overview-action-number">{viewingsCount}</span><div><b>Coordinate property viewings</b><small>Confirm requested times with each buyer.</small></div><Link href="/viewings">Open</Link></li>
          </ul>
        </section>

        <section className="overview-recent-card">
          <div className="section-card-heading">
            <div><span className="workspace-eyebrow">RECENT ACTIVITY</span><h2>Latest buyer inquiries</h2></div>
            <Link className="overview-see-all" href="/inquiries">See new inquiries →</Link>
          </div>
          {recentInquiries.length ? (
            <ul className="overview-recent-list">
              {recentInquiries.map((inquiry) => (
                <li key={inquiry.client_inquiry_id}>
                  <span className="overview-recent-initials">{inquiry.buyer_name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span>
                  <div className="overview-recent-copy"><b>{inquiry.buyer_name}</b><span>{inquiry.property_name || inquiry.inquiry_type || 'General inquiry'}</span></div>
                  <time>{displayDate(inquiry.inquiry_date)}</time>
                  <button className="overview-open-button" type="button" onClick={() => page.setSelectedInquiry(inquiry)}>Review</button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="overview-no-activity"><b>No inquiries to show yet</b><span>New buyer requests will appear here.</span></div>
          )}
        </section>
      </div>
      <InquiryDialogHost controller={page} />
    </InquirySectionLayout>
  );
}
