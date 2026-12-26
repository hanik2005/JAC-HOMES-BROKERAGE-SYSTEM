import type { Inquiry } from './types';

type InquirySummaryProps = { inquiries: Inquiry[] };

export default function InquirySummary({ inquiries }: InquirySummaryProps) {
  const newCount = inquiries.filter((inquiry) => inquiry.inquiry_status === 'new').length;
  const followUpCount = inquiries.filter((inquiry) => inquiry.inquiry_status === 'contacted').length;
  const viewingCount = inquiries.filter((inquiry) => ['viewing_requested', 'viewing_scheduled'].includes(inquiry.inquiry_status)).length;

  return (
    <>
      <section className="workspace-stats" aria-label="Inquiry totals">
        <article className="workspace-stat-card">
          <div className="workspace-stat-top"><span>ALL INQUIRIES</span><i className="stat-icon green">✉</i></div>
          <b>{inquiries.length}</b><small>Guest buyer requests</small>
        </article>
        <article className="workspace-stat-card">
          <div className="workspace-stat-top"><span>NEW LEADS</span><i className="stat-icon gold">✦</i></div>
          <b>{newCount}</b><small>Waiting for first contact</small>
        </article>
        <article className="workspace-stat-card">
          <div className="workspace-stat-top"><span>AGENT FOLLOW-UP</span><i className="stat-icon blue">↗</i></div>
          <b>{followUpCount}</b><small>Contact started</small>
        </article>
        <article className="workspace-stat-card">
          <div className="workspace-stat-top"><span>VIEWING REQUESTS</span><i className="stat-icon lilac">▦</i></div>
          <b>{viewingCount}</b><small>Coordinate with the buyer</small>
        </article>
      </section>

      <section className="pipeline-panel">
        <div className="pipeline-heading"><div><h2>Buyer inquiry process</h2><p>Move a guest inquiry from first contact toward a viewing.</p></div><span>WORKFLOW</span></div>
        <div className="pipeline-steps">
          <div className="pipeline-step active"><span>01</span><div><b>New inquiry</b><small>{newCount} waiting</small></div></div>
          <i className="pipeline-connector" />
          <div className="pipeline-step"><span>02</span><div><b>Agent follow-up</b><small>{followUpCount} in contact</small></div></div>
          <i className="pipeline-connector" />
          <div className="pipeline-step"><span>03</span><div><b>Viewing</b><small>{viewingCount} requests</small></div></div>
          <i className="pipeline-connector" />
          <div className="pipeline-step"><span>04</span><div><b>Next steps</b><small>Offer · reservation · sale</small></div></div>
        </div>
      </section>
    </>
  );
}
