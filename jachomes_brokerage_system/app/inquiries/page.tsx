'use client';

import InquiryList from '@/components/inquiry-shared/inquiry-list';
import InquiryDialogHost from '@/components/inquiry-shared/inquiry-dialog-host';
import InquirySectionLayout from '@/components/inquiry-shared/inquiry-section-layout';
import LoginRedirect from '@/components/inquiry-shared/login-redirect';
import useInquiryController from '@/components/inquiry-shared/inquiry-shared-script/use-inquiry-controller';
import { viewTitles } from '@/components/inquiry-shared/inquiry-shared-script/types';

export default function InquiriesPage() {
  const page = useInquiryController();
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
          <p>Review buyer contact details, property interest, and assigned follow-up.</p>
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
      />
      <InquiryDialogHost controller={page} />
    </InquirySectionLayout>
  );
}
