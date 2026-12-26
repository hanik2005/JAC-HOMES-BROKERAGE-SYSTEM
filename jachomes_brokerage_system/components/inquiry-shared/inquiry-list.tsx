import type { Inquiry, InquirySection } from './types';
import { displayDate, statusLabels, viewTitles } from './types';

type InquiryListProps = {
  activeView: InquirySection;
  inquiries: Inquiry[];
  totalCount: number;
  loading: boolean;
  search: string;
  onSearchChange: (value: string) => void;
  onReview: (inquiry: Inquiry) => void;
};

export default function InquiryList({
  activeView,
  inquiries,
  totalCount,
  loading,
  search,
  onSearchChange,
  onReview,
}: InquiryListProps) {
  const title = activeView === 'overview' ? 'Recent buyer inquiries' : viewTitles[activeView].title;

  return (
    <section className="inquiry-table-panel">
      <div className="inquiry-table-heading">
        <div><h2>{title}</h2><p>Guest inquiries move through agent follow-up and viewing coordination.</p></div>
        <label className="workspace-search"><span>⌕</span><input value={search} onChange={(event) => onSearchChange(event.target.value)} placeholder="Search buyer, property or agent" /></label>
      </div>
      <div className="inquiry-table-scroll">
        <table className="inquiry-table">
          <thead><tr><th>BUYER</th><th>PROPERTY INTEREST</th><th>DATE RECEIVED</th><th>ASSIGNED AGENT</th><th>STATUS</th><th>ACTION</th></tr></thead>
          <tbody>
            {inquiries.map((inquiry) => (
              <tr key={inquiry.client_inquiry_id}>
                <td><div className="buyer-cell"><span className="buyer-initials">{inquiry.buyer_name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span><div><b>{inquiry.buyer_name}</b><small>{inquiry.email}</small></div></div></td>
                <td><b className="table-property-name">{inquiry.property_name || inquiry.inquiry_type || 'General inquiry'}</b><small className="table-subline">{inquiry.property_code || inquiry.inquiry_type}</small></td>
                <td>{displayDate(inquiry.inquiry_date)}</td>
                <td>{inquiry.assigned_agent_name || <span className="unassigned-label">Not assigned</span>}</td>
                <td><span className={`inquiry-status status-${inquiry.inquiry_status}`}>{statusLabels[inquiry.inquiry_status] || inquiry.inquiry_status}</span></td>
                <td><button className="table-view-button" type="button" onClick={() => onReview(inquiry)}>Review <span>→</span></button></td>
              </tr>
            ))}
            {inquiries.length === 0 && (
              <tr><td colSpan={6}><div className="inquiry-empty"><span>✉</span><b>{loading ? 'Loading inquiries…' : 'No inquiries in this view yet.'}</b><small>Guest property inquiries will appear here after submission.</small></div></td></tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="inquiry-table-footer"><span>Showing {inquiries.length} of {totalCount} inquiries</span><span>Contact buyers promptly and confirm viewing times directly.</span></div>
    </section>
  );
}
