import type { Inquiry, InquirySection } from './brokerage-scripts/types';
import { approvalStatusLabels, displayDate, statusLabels, viewTitles } from './brokerage-scripts/types';
import TablePagination, { useTablePagination } from './table-pagination';

type InquiryListProps = {
  activeView: InquirySection;
  inquiryKind?: 'buyer' | 'seller' | 'all';
  inquiries: Inquiry[];
  totalCount: number;
  loading: boolean;
  search: string;
  onSearchChange: (value: string) => void;
  onReview: (inquiry: Inquiry) => void;
  onReserve?: (inquiry: Inquiry) => void;
};

const initials = (name: string) => name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase();

export default function InquiryList({
  activeView,
  inquiryKind = 'all',
  inquiries,
  totalCount,
  loading,
  search,
  onSearchChange,
  onReview,
  onReserve,
}: InquiryListProps) {
  const title = activeView === 'overview' ? 'Recent buyer and seller inquiries' : viewTitles[activeView].title;
  const emptyColumns = inquiryKind === 'buyer' ? 8 : inquiryKind === 'seller' ? 11 : 9;
  const { page, pageCount, pageItems, pageSize, setPage } = useTablePagination(inquiries);

  return (
    <section className={`inquiry-table-panel inquiry-table-panel-${inquiryKind}`}>
      <div className="inquiry-table-heading">
        <div>
          <h2>{title}</h2>
          <p>{inquiryKind === 'buyer'
            ? 'Buyer contact details, property interest, approval, and reservation status.'
            : inquiryKind === 'seller'
              ? 'Seller contact details, offered property, ownership, price, and listing assignment.'
              : 'Review client contact details, property information, assignment, and workflow.'}</p>
        </div>
        <label className="workspace-search">
          <span aria-hidden="true">⌕</span>
          <input
            value={search}
            onChange={(event) => { setPage(1); onSearchChange(event.target.value); }}
            placeholder={inquiryKind === 'seller' ? 'Search seller, property or agent' : 'Search client, property or agent'}
          />
        </label>
      </div>
      <div className="inquiry-table-scroll">
        <table className="inquiry-table">
          {inquiryKind === 'buyer' ? (
            <>
              <thead><tr><th>BUYER / CONTACT</th><th>PROPERTY INTEREST</th><th>DATE RECEIVED</th><th>ADDED BY</th><th>ASSIGNED AGENT</th><th>REVIEW</th><th>LEAD STATUS</th><th>ACTION</th></tr></thead>
              <tbody>
                {pageItems.map((inquiry) => (
                  <tr key={inquiry.client_inquiry_id}>
                    <td><div className="buyer-cell"><span className="buyer-initials" aria-hidden="true">{initials(inquiry.buyer_name)}</span><div><b>{inquiry.buyer_name}</b><small>{inquiry.email}</small><small>{inquiry.phone_number}</small></div></div></td>
                    <td><b className="table-property-name">{inquiry.property_name || inquiry.inquiry_type || 'General inquiry'}</b><small className="table-subline">{inquiry.property_code || inquiry.inquiry_message?.split('\n').find((line) => line.startsWith('Preferred location:'))?.replace('Preferred location: ', '') || 'No specific listing selected'}</small></td>
                    <td>{displayDate(inquiry.inquiry_date)}</td>
                    <td>{inquiry.created_by_name || 'None'}</td>
                    <td>{inquiry.assigned_agent_name || <span className="unassigned-label">Not assigned</span>}</td>
                    <td><span className={`approval-status approval-${inquiry.approval_status}`}>{approvalStatusLabels[inquiry.approval_status]}</span></td>
                    <td><span className={`inquiry-status status-${inquiry.inquiry_status}`}>{statusLabels[inquiry.inquiry_status] || inquiry.inquiry_status}</span></td>
                    <td className="inquiry-row-actions">
                      <button className="table-view-button" type="button" onClick={() => onReview(inquiry)}>{inquiry.can_edit ? 'Open' : 'View'} <span aria-hidden="true">→</span></button>
                      {onReserve && inquiry.can_edit && inquiry.approval_status === 'approved' && inquiry.inquiry_status !== 'reserved' && (
                        <button className="table-reserve-button" type="button" onClick={() => onReserve(inquiry)}>Reserve property</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </>
          ) : inquiryKind === 'seller' ? (
            <>
              <thead><tr><th>SELLER / CONTACT</th><th>PROPERTY OFFER</th><th>OWNER TYPE</th><th>LOCATION</th><th>ASKING PRICE</th><th>DATE RECEIVED</th><th>ADDED BY</th><th>LISTING AGENT</th><th>REVIEW</th><th>LISTING</th><th>ACTION</th></tr></thead>
              <tbody>
                {pageItems.map((inquiry) => (
                  <tr key={inquiry.client_inquiry_id}>
                    <td><div className="buyer-cell"><span className="buyer-initials" aria-hidden="true">{initials(inquiry.buyer_name)}</span><div><b>{inquiry.buyer_name}</b><small>{inquiry.email}</small><small>{inquiry.phone_number}</small><small>Facebook: {inquiry.facebook_name || 'Not provided'}</small></div></div></td>
                    <td><b className="table-property-name">{inquiry.seller_properties[0]?.property_name || inquiry.seller_properties[0]?.property_type || inquiry.seller_property_type || 'Property offered for sale'}{inquiry.seller_properties.length > 1 ? ` + ${inquiry.seller_properties.length - 1} more` : ''}</b><small className="table-subline">Owner: {inquiry.property_owner_name || 'Not provided'}</small></td>
                    <td>{inquiry.property_owner_type === 'developer' ? 'Company / developer' : 'Individual / non-developer'}</td>
                    <td>{inquiry.seller_property_location || 'Not provided'}</td>
                    <td>{inquiry.seller_asking_price === null ? 'Not provided' : `₱${Number(inquiry.seller_asking_price).toLocaleString('en-PH')}`}</td>
                    <td>{displayDate(inquiry.inquiry_date)}</td>
                    <td>{inquiry.created_by_name || 'None'}</td>
                    <td>{inquiry.assigned_agent_name || <span className="unassigned-label">Broker-managed / not assigned</span>}</td>
                    <td><span className={`approval-status approval-${inquiry.approval_status}`}>{approvalStatusLabels[inquiry.approval_status]}</span></td>
                    <td>{inquiry.seller_properties.length > 0 && inquiry.seller_properties.every((property) => property.listing_property_id !== null) ? <span className="approval-status approval-approved">All listed</span> : <span className="unassigned-label">{inquiry.seller_properties.filter((property) => property.listing_property_id !== null).length} / {inquiry.seller_properties.length} listed</span>}</td>
                    <td><button className="table-view-button" type="button" onClick={() => onReview(inquiry)}>{inquiry.can_edit ? 'Open' : 'View'} <span aria-hidden="true">→</span></button></td>
                  </tr>
                ))}
              </tbody>
            </>
          ) : (
            <>
              <thead><tr><th>CLIENT</th><th>INQUIRY</th><th>PROPERTY DETAILS</th><th>DATE RECEIVED</th><th>ADDED BY</th><th>HANDLED BY</th><th>BROKER REVIEW</th><th>BUYER WORKFLOW</th><th>ACTION</th></tr></thead>
              <tbody>
                {pageItems.map((inquiry) => (
                  <tr key={inquiry.client_inquiry_id}>
                    <td><div className="buyer-cell"><span className="buyer-initials" aria-hidden="true">{initials(inquiry.buyer_name)}</span><div><b>{inquiry.buyer_name}</b><small>{inquiry.email}</small></div></div></td>
                    <td><span className={`inquiry-kind inquiry-kind-${inquiry.inquiry_kind}`}>{inquiry.inquiry_kind === 'seller' ? 'Seller' : 'Buyer'}</span></td>
                    <td><b className="table-property-name">{inquiry.inquiry_kind === 'seller' ? inquiry.seller_properties[0]?.property_name || inquiry.seller_properties[0]?.property_type || inquiry.seller_property_type || 'Property offered for sale' : inquiry.property_name || inquiry.inquiry_type || 'General inquiry'}{inquiry.inquiry_kind === 'seller' && inquiry.seller_properties.length > 1 ? ` + ${inquiry.seller_properties.length - 1} more` : ''}</b><small className="table-subline">{inquiry.inquiry_kind === 'seller' ? `${inquiry.property_owner_type === 'developer' ? 'Company / developer' : 'Individual / non-developer'} · ${inquiry.seller_properties[0]?.location || inquiry.seller_property_location || 'Location not listed'}` : inquiry.property_code || inquiry.inquiry_type}</small></td>
                    <td>{displayDate(inquiry.inquiry_date)}</td>
                    <td>{inquiry.created_by_name || 'None'}</td>
                    <td>{inquiry.assigned_agent_name || <span className="unassigned-label">Not assigned</span>}</td>
                    <td><span className={`approval-status approval-${inquiry.approval_status}`}>{approvalStatusLabels[inquiry.approval_status]}</span></td>
                    <td>{inquiry.inquiry_kind === 'seller' ? <span className="unassigned-label">Not applicable</span> : <span className={`inquiry-status status-${inquiry.inquiry_status}`}>{statusLabels[inquiry.inquiry_status] || inquiry.inquiry_status}</span>}</td>
                    <td><button className="table-view-button" type="button" onClick={() => onReview(inquiry)}>{inquiry.can_edit ? 'Open' : 'View'} <span aria-hidden="true">→</span></button></td>
                  </tr>
                ))}
              </tbody>
            </>
          )}
          {inquiries.length === 0 && <tbody><tr><td colSpan={emptyColumns}><div className="inquiry-empty"><span aria-hidden="true">✉</span><b>{loading ? 'Loading inquiries...' : 'No inquiries in this view yet.'}</b><small>Submitted public inquiries will appear here after review.</small></div></td></tr></tbody>}
        </table>
      </div>
      <div className="inquiry-table-footer">
        <span>{totalCount} total inquiries</span>
        <span>Public inquiries show None in the Added by column.</span>
      </div>
      <TablePagination itemCount={inquiries.length} page={page} pageCount={pageCount} pageSize={pageSize} onPageChange={setPage} />
    </section>
  );
}
