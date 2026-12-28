'use client';

import InquiryDialogHost from '@/components/inquiry-shared/inquiry-dialog-host';
import InquirySectionLayout from '@/components/inquiry-shared/inquiry-section-layout';
import LoginRedirect from '@/components/inquiry-shared/login-redirect';
import useInquiryController from '@/components/inquiry-shared/inquiry-shared-script/use-inquiry-controller';
import { displayDate, statusLabels, viewTitles } from '@/components/inquiry-shared/inquiry-shared-script/types';

export default function FollowupPage() {
  const page = useInquiryController();
  const copy = viewTitles.followup;

  if (!page.sessionReady) {
    return <main className="workspace-loading"><span className="loading-spinner" />Checking staff sign-in…</main>;
  }
  if (!page.user) {
    return <LoginRedirect />;
  }

  const followups = page.filteredInquiries.filter((inquiry) => inquiry.approval_status === 'approved' && inquiry.inquiry_status === 'contacted');
  const waitingForAgent = followups.filter((inquiry) => !inquiry.assigned_agent_id).length;

  return (
    <InquirySectionLayout
      section="followup"
      title={copy.title}
      description={copy.description}
      user={page.user}
      agents={page.agents}
      message={page.sessionMessage}
      loading={page.loadingInquiries}
      onRefresh={() => void page.loadInquiries()}
      onSignOut={() => void page.handleSignOut()}
    >
      <section className="followup-overview-banner">
        <div className="followup-overview-copy"><span className="workspace-eyebrow">ACTIVE BUYER CONVERSATIONS</span><h2>Keep every interested buyer moving</h2><p>Record the next step and keep the assigned agent visible to the team.</p></div>
        <div className="followup-total"><b>{followups.length}</b><span>in follow-up</span></div>
        <div className="followup-total followup-unassigned"><b>{waitingForAgent}</b><span>need assignment</span></div>
      </section>
      <section className="followup-queue-section">
        <div className="followup-queue-heading"><div><h2>Agent follow-up queue</h2><p>Buyers who have already received an initial response.</p></div><label className="workspace-search"><span aria-hidden="true">⌕</span><input value={page.search} onChange={(event) => page.setSearch(event.target.value)} placeholder="Search buyer or agent" /></label></div>
        {followups.length ? (
          <div className="followup-card-grid">
            {followups.map((inquiry) => (
              <article className="followup-card" key={inquiry.client_inquiry_id}>
                <div className="followup-card-top"><span className="followup-client-avatar">{inquiry.buyer_name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span><span className={`inquiry-status status-${inquiry.inquiry_status}`}>{statusLabels[inquiry.inquiry_status]}</span></div>
                <h3>{inquiry.buyer_name}</h3>
                <p className="followup-property">{inquiry.inquiry_kind === 'seller' ? inquiry.seller_property_type || 'Property offered for sale' : inquiry.property_name || inquiry.inquiry_type || 'General inquiry'}</p>
                <div className="followup-card-details"><span><b>Assigned agent</b>{inquiry.assigned_agent_name || 'Not assigned'}</span><span><b>Received</b>{displayDate(inquiry.inquiry_date)}</span></div>
                <div className="followup-next-step"><span aria-hidden="true">↗</span><p>Contact the buyer and record whether they want to arrange a property viewing.</p></div>
                <button className="followup-review-button" type="button" onClick={() => page.setSelectedInquiry(inquiry)}>Review conversation <span aria-hidden="true">→</span></button>
              </article>
            ))}
          </div>
        ) : (
          <div className="followup-empty-state"><span aria-hidden="true">↗</span><h3>No active follow-ups</h3><p>Inquiries move here after an agent marks the first contact as complete.</p></div>
        )}
      </section>
      <InquiryDialogHost controller={page} />
    </InquirySectionLayout>
  );
}
