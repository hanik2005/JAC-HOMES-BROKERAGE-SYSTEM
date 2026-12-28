import type { Inquiry } from './inquiry-shared-script/types';

type InquirySummaryProps = { inquiries: Inquiry[] };

export default function InquirySummary({ inquiries }: InquirySummaryProps) {
  const buyerInquiries = inquiries.filter((inquiry) => inquiry.inquiry_kind === 'buyer');
  const newCount = buyerInquiries.filter((inquiry) => inquiry.inquiry_status === 'new').length;
  const followUpCount = buyerInquiries.filter((inquiry) => inquiry.inquiry_status === 'contacted').length;
  const viewingCount = buyerInquiries.filter((inquiry) => ['viewing_requested', 'viewing_scheduled'].includes(inquiry.inquiry_status)).length;
  const sellerCount = inquiries.filter((inquiry) => inquiry.inquiry_kind === 'seller').length;

  return (
    <>
      <section className="workspace-stats" aria-label="Inquiry totals">
        <article className="workspace-stat-card">
          <div className="workspace-stat-top"><span>APPROVED LEADS</span><i className="stat-icon green">✉</i></div>
          <b>{inquiries.length}</b><small>Buyer and seller inquiries</small>
        </article>
        <article className="workspace-stat-card">
          <div className="workspace-stat-top"><span>NEW BUYER LEADS</span><i className="stat-icon gold">✦</i></div>
          <b>{newCount}</b><small>Waiting for first contact</small>
        </article>
        <article className="workspace-stat-card">
          <div className="workspace-stat-top"><span>BUYER FOLLOW-UP</span><i className="stat-icon blue">↗</i></div>
          <b>{followUpCount}</b><small>Contact started</small>
        </article>
        <article className="workspace-stat-card">
          <div className="workspace-stat-top"><span>SELLER LEADS</span><i className="stat-icon lilac">⌂</i></div>
          <b>{sellerCount}</b><small>{viewingCount} buyer viewing requests</small>
        </article>
      </section>

      <section className="pipeline-panel">
        <div className="pipeline-heading"><div><h2>Buyer inquiry process</h2><p>Buyer follow-up and viewing progress after broker approval.</p></div><span>BUYERS ONLY</span></div>
        <div className="pipeline-steps">
          <div className="pipeline-step active"><span>01</span><div><b>New lead</b><small>{newCount} waiting</small></div></div>
          <i className="pipeline-connector" />
          <div className="pipeline-step"><span>02</span><div><b>Agent follow-up</b><small>{followUpCount} in contact</small></div></div>
          <i className="pipeline-connector" />
          <div className="pipeline-step"><span>03</span><div><b>Viewing</b><small>{viewingCount} requests</small></div></div>
          <i className="pipeline-connector" />
          <div className="pipeline-step"><span>04</span><div><b>Next steps</b><small>Offer, reservation, sale</small></div></div>
        </div>
      </section>
    </>
  );
}
