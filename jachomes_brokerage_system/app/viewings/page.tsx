'use client';

import InquiryDialogHost from '@/components/inquiry-shared/inquiry-dialog-host';
import InquirySectionLayout from '@/components/inquiry-shared/inquiry-section-layout';
import LoginRedirect from '@/components/inquiry-shared/login-redirect';
import useInquiryController from '@/components/inquiry-shared/inquiry-shared-script/use-inquiry-controller';
import { displayDate, statusLabels, viewTitles } from '@/components/inquiry-shared/inquiry-shared-script/types';

export default function ViewingsPage() {
  const page = useInquiryController();
  const copy = viewTitles.viewings;

  if (!page.sessionReady) {
    return <main className="workspace-loading"><span className="loading-spinner" />Checking staff sign-in…</main>;
  }
  if (!page.user) {
    return <LoginRedirect />;
  }

  const viewingInquiries = page.filteredInquiries.filter((inquiry) => inquiry.inquiry_kind === 'buyer' && inquiry.approval_status === 'approved' && ['viewing_requested', 'viewing_scheduled'].includes(inquiry.inquiry_status));
  const requested = viewingInquiries.filter((inquiry) => inquiry.inquiry_status === 'viewing_requested');
  const scheduled = viewingInquiries.filter((inquiry) => inquiry.inquiry_status === 'viewing_scheduled');

  return (
    <InquirySectionLayout
      section="viewings"
      title={copy.title}
      description={copy.description}
      user={page.user}
      agents={page.agents}
      message={page.sessionMessage}
      loading={page.loadingInquiries}
      onRefresh={() => void page.loadInquiries()}
      onSignOut={() => void page.handleSignOut()}
    >
      <section className="viewings-intro-panel">
        <div className="viewings-intro-symbol" aria-hidden="true">▦</div>
        <div><span className="workspace-eyebrow">PROPERTY APPOINTMENTS</span><h2>Coordinate a time that works for everyone</h2><p>Call the buyer and assigned agent to confirm the property, date, and meeting time.</p></div>
        <div className="viewings-count-pill"><b>{viewingInquiries.length}</b><span>viewing requests</span></div>
      </section>
      <div className="viewings-board">
        <section className="viewings-lane requested-lane">
          <header><span className="viewings-lane-icon" aria-hidden="true">◷</span><div><h2>Needs a schedule</h2><p>Confirm a date and time with the buyer.</p></div><b>{requested.length}</b></header>
          {requested.length ? requested.map((inquiry) => (
            <article className="viewing-request-card" key={inquiry.client_inquiry_id}>
              <div className="viewing-card-date"><span>REQUEST RECEIVED</span><b>{displayDate(inquiry.inquiry_date)}</b></div>
              <h3>{inquiry.buyer_name}</h3>
              <p>{inquiry.property_name || inquiry.inquiry_type || 'General inquiry'}</p>
              <div className="viewing-contact-line"><span>Agent</span><b>{inquiry.assigned_agent_name || 'Not assigned'}</b></div>
              <div className="viewing-card-actions"><a href={`tel:${inquiry.phone_number}`}>Call buyer</a><button type="button" onClick={() => page.setSelectedInquiry(inquiry)}>Manage request</button></div>
            </article>
          )) : <div className="viewings-lane-empty">No viewing requests need a schedule.</div>}
        </section>
        <section className="viewings-lane scheduled-lane">
          <header><span className="viewings-lane-icon" aria-hidden="true">✓</span><div><h2>Scheduled with buyer</h2><p>Appointment has been confirmed with the buyer.</p></div><b>{scheduled.length}</b></header>
          {scheduled.length ? scheduled.map((inquiry) => (
            <article className="viewing-request-card scheduled-card" key={inquiry.client_inquiry_id}>
              <div className="viewing-card-date"><span>STATUS</span><b>{statusLabels[inquiry.inquiry_status]}</b></div>
              <h3>{inquiry.buyer_name}</h3>
              <p>{inquiry.property_name || inquiry.inquiry_type || 'General inquiry'}</p>
              <div className="viewing-contact-line"><span>Agent</span><b>{inquiry.assigned_agent_name || 'Not assigned'}</b></div>
              <div className="viewing-card-actions"><a href={`tel:${inquiry.phone_number}`}>Call buyer</a><button type="button" onClick={() => page.setSelectedInquiry(inquiry)}>View details</button></div>
            </article>
          )) : <div className="viewings-lane-empty">Confirmed appointments will appear here.</div>}
        </section>
      </div>
      <InquiryDialogHost controller={page} />
    </InquirySectionLayout>
  );
}
