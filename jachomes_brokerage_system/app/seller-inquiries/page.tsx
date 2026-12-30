'use client';

import InquiryDialogHost from '@/components/brokerage-shared/inquiry-dialog-host';
import InquiryList from '@/components/brokerage-shared/inquiry-list';
import InquirySectionLayout from '@/components/brokerage-shared/inquiry-section-layout';
import LoginRedirect from '@/components/brokerage-shared/login-redirect';
import useInquiryController from '@/components/brokerage-shared/brokerage-scripts/use-inquiry-controller';
import { viewTitles } from '@/components/brokerage-shared/brokerage-scripts/types';

export default function SellerInquiriesPage() {
  const page = useInquiryController();
  const copy = viewTitles['seller-inquiries'];

  if (!page.sessionReady) {
    return <main className="workspace-loading"><span className="loading-spinner" />Checking staff sign-in...</main>;
  }
  if (!page.user) return <LoginRedirect />;

  const sellerInquiries = page.filteredInquiries.filter(
    (inquiry) => inquiry.inquiry_kind === 'seller' && inquiry.approval_status === 'approved',
  );
  const needingListing = sellerInquiries.filter((inquiry) => !inquiry.property_id).length;

  return (
    <InquirySectionLayout
      section="seller-inquiries"
      title={copy.title}
      description={copy.description}
      user={page.user}
      agents={page.agents}
      message={page.sessionMessage}
      loading={page.loadingInquiries}
      onRefresh={() => void page.loadInquiries()}
      onSignOut={() => void page.handleSignOut()}
    >
      <section className="inquiries-intro-card seller-inquiries-intro-card">
        <div className="inquiries-intro-icon" aria-hidden="true">⌂</div>
        <div className="inquiries-intro-copy">
          <span className="workspace-eyebrow">PROPERTY OFFER QUEUE</span>
          <h2>Approved seller leads</h2>
          <p>Review owner type and property details, then prepare a listing for the assigned agent.</p>
        </div>
        <div className="inquiries-queue-count"><b>{sellerInquiries.length}</b><span>seller leads</span></div>
        <div className="inquiries-queue-count needs-assignment"><b>{needingListing}</b><span>not listed</span></div>
      </section>
      <InquiryList
        activeView="seller-inquiries"
        inquiryKind="seller"
        inquiries={sellerInquiries}
        totalCount={page.inquiries.filter((inquiry) => inquiry.inquiry_kind === 'seller' && inquiry.approval_status === 'approved').length}
        loading={page.loadingInquiries}
        search={page.search}
        onSearchChange={page.setSearch}
        onReview={page.setSelectedInquiry}
      />
      <InquiryDialogHost controller={page} />
    </InquirySectionLayout>
  );
}
