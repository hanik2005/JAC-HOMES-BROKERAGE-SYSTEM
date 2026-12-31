import type { Inquiry } from './brokerage-scripts/types';

type InquirySummaryProps = { inquiries: Inquiry[] };

export default function InquirySummary({ inquiries }: InquirySummaryProps) {
  const buyerInquiries = inquiries.filter((inquiry) => inquiry.inquiry_kind === 'buyer');
  const newCount = buyerInquiries.filter((inquiry) => inquiry.inquiry_status === 'new').length;
  const reservedCount = buyerInquiries.filter((inquiry) => inquiry.inquiry_status === 'reserved').length;
  const sellerCount = inquiries.filter((inquiry) => inquiry.inquiry_kind === 'seller').length;

  return (
    <>
      <section className="workspace-stats" aria-label="Brokerage totals">
        <article className="workspace-stat-card">
          <div className="workspace-stat-top"><span>NEW LEADS</span><i className="stat-icon green">✉</i></div>
          <b>{newCount}</b><small>Ready for a reservation decision</small>
        </article>
        <article className="workspace-stat-card">
          <div className="workspace-stat-top"><span>SELLER LEADS</span><i className="stat-icon gold">⌂</i></div>
          <b>{sellerCount}</b><small>Approved property offers</small>
        </article>
        <article className="workspace-stat-card">
          <div className="workspace-stat-top"><span>RESERVATIONS</span><i className="stat-icon blue">▣</i></div>
          <b>{reservedCount}</b><small>Converted from buyer leads</small>
        </article>
        <article className="workspace-stat-card">
          <div className="workspace-stat-top"><span>MONTHLY PAY</span><i className="stat-icon lilac">₱</i></div>
          <b>—</b><small>Payment records</small>
        </article>
      </section>

      <section className="pipeline-panel">
        <div className="pipeline-heading"><div><h2>Buyer sales process</h2><p>A public lead moves to reservation when the buyer is ready.</p></div><span>BUYER LEADS</span></div>
        <div className="pipeline-steps">
          <div className="pipeline-step active"><span>01</span><div><b>New lead</b><small>{newCount} waiting</small></div></div>
          <i className="pipeline-connector" />
          <div className="pipeline-step"><span>02</span><div><b>Reservation</b><small>{reservedCount} reserved</small></div></div>
          <i className="pipeline-connector" />
          <div className="pipeline-step"><span>03</span><div><b>Payment schedules</b><small>Contract installment tracking</small></div></div>
        </div>
      </section>
    </>
  );
}
