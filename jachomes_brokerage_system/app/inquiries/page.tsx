'use client';

import { useState } from 'react';
import InquiryList from '@/components/brokerage-shared/inquiry-list';
import InquiryDialogHost from '@/components/brokerage-shared/inquiry-dialog-host';
import InquirySectionLayout from '@/components/brokerage-shared/inquiry-section-layout';
import LoginRedirect from '@/components/brokerage-shared/login-redirect';
import ReservationCreateDialog from '@/components/brokerage-shared/reservation-create-dialog';
import useInquiryController from '@/components/brokerage-shared/brokerage-scripts/use-inquiry-controller';
import type { Inquiry } from '@/components/brokerage-shared/brokerage-scripts/types';
import { viewTitles } from '@/components/brokerage-shared/brokerage-scripts/types';

export default function InquiriesPage() {
  const page = useInquiryController();
  const [reservationInquiry, setReservationInquiry] = useState<Inquiry | null>(null);
  const copy = viewTitles.new;

  if (!page.sessionReady) {
    return <main className="workspace-loading"><span className="loading-spinner" />Checking staff sign-in...</main>;
  }
  if (!page.user) return <LoginRedirect />;

  const newInquiries = page.filteredInquiries.filter(
    (inquiry) => inquiry.inquiry_kind === 'buyer'
      && inquiry.approval_status === 'approved'
      && inquiry.inquiry_status === 'new',
  );
  const unassignedCount = newInquiries.filter((inquiry) => !inquiry.assigned_agent_id).length;

  return (
    <>
    <InquirySectionLayout
      section="new"
      title={copy.title}
      description={copy.description}
      user={page.user}
      agents={page.agents}
      message={page.sessionMessage}
      loading={page.loadingInquiries}
      onRefresh={() => void page.loadInquiries()}
      onSignOut={() => void page.handleSignOut()}
    >
      <section className="inquiries-intro-card">
        <div className="inquiries-intro-icon" aria-hidden="true">✉</div>
        <div className="inquiries-intro-copy">
          <span className="workspace-eyebrow">FIRST RESPONSE QUEUE</span>
          <h2>Newest approved buyer leads</h2>
          <p>Review buyer details and reserve a property when the buyer is ready.</p>
        </div>
        <div className="inquiries-queue-count"><b>{newInquiries.length}</b><span>new leads</span></div>
        <div className="inquiries-queue-count needs-assignment"><b>{unassignedCount}</b><span>need an agent</span></div>
      </section>
      <InquiryList
        activeView="new"
        inquiryKind="buyer"
        inquiries={newInquiries}
        totalCount={page.inquiries.filter((inquiry) => inquiry.inquiry_kind === 'buyer' && inquiry.approval_status === 'approved' && inquiry.inquiry_status === 'new').length}
        loading={page.loadingInquiries}
        search={page.search}
        onSearchChange={page.setSearch}
        onReview={page.setSelectedInquiry}
        onReserve={setReservationInquiry}
      />
      <InquiryDialogHost controller={page} />
    </InquirySectionLayout>
    {reservationInquiry && page.user && (
      <ReservationCreateDialog
        user={page.user}
        inquiry={reservationInquiry}
        onClose={() => setReservationInquiry(null)}
        onCreated={() => { setReservationInquiry(null); void page.loadInquiries(); }}
      />
    )}
    </>
  );
}
