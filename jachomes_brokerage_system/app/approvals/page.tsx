'use client';

import { useState } from 'react';
import InquiryDialogHost from '@/components/brokerage-shared/inquiry-dialog-host';
import InquiryList from '@/components/brokerage-shared/inquiry-list';
import InquirySectionLayout from '@/components/brokerage-shared/inquiry-section-layout';
import LoginRedirect from '@/components/brokerage-shared/login-redirect';
import useInquiryController from '@/components/brokerage-shared/brokerage-scripts/use-inquiry-controller';
import { isBrokerRole, viewTitles } from '@/components/brokerage-shared/brokerage-scripts/types';

export default function ApprovalsPage() {
  const page = useInquiryController();
  const [approvalFilter, setApprovalFilter] = useState<'pending_review' | 'approved' | 'rejected'>('pending_review');
  const copy = viewTitles.approvals;

  if (!page.sessionReady) {
    return <main className="workspace-loading"><span className="loading-spinner" />Checking staff sign-in...</main>;
  }
  if (!page.user) return <LoginRedirect />;
  if (!isBrokerRole(page.user.role)) {
    return <main className="workspace-access-denied" role="alert">Broker approval access is available to the Administrator role only.</main>;
  }

  const filteredInquiries = page.filteredInquiries.filter((inquiry) => inquiry.approval_status === approvalFilter);
  const pendingCount = page.inquiries.filter((inquiry) => inquiry.approval_status === 'pending_review').length;

  return (
    <InquirySectionLayout
      section="approvals"
      title={copy.title}
      description={copy.description}
      user={page.user}
      agents={page.agents}
      message={page.sessionMessage}
      loading={page.loadingInquiries}
      onRefresh={() => void page.loadInquiries()}
      onSignOut={() => void page.handleSignOut()}
    >
      <section className="inquiries-intro-card approval-intro-card">
        <div className="inquiries-intro-icon" aria-hidden="true">✓</div>
        <div className="inquiries-intro-copy">
          <span className="workspace-eyebrow">BROKER REVIEW</span>
          <h2>Review buyer and seller leads</h2>
          <p>Approve a lead to release it to the assigned sales agent, or reject it with a reason.</p>
        </div>
        <div className="inquiries-queue-count"><b>{pendingCount}</b><span>awaiting review</span></div>
      </section>
      <label className="approval-filter-control">
        <span>Show inquiries</span>
        <select className="form-select" value={approvalFilter} onChange={(event) => setApprovalFilter(event.target.value as typeof approvalFilter)}>
          <option value="pending_review">Waiting for review</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </label>
      <InquiryList
        key={approvalFilter}
        activeView="approvals"
        inquiries={filteredInquiries}
        totalCount={page.inquiries.filter((inquiry) => inquiry.approval_status === approvalFilter).length}
        loading={page.loadingInquiries}
        search={page.search}
        onSearchChange={page.setSearch}
        onReview={page.setSelectedInquiry}
      />
      <InquiryDialogHost controller={page} />
    </InquirySectionLayout>
  );
}
