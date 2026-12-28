export type StaffUser = {
  id: number;
  name: string;
  email: string;
  role: string;
};

export type Inquiry = {
  client_inquiry_id: number;
  buyer_id: number;
  property_id: number | null;
  assigned_agent_id: number | null;
  created_by_user_id: number | null;
  inquiry_type: string;
  inquiry_kind: 'buyer' | 'seller';
  inquiry_message: string | null;
  inquiry_status: string;
  approval_status: 'pending_review' | 'approved' | 'rejected';
  inquiry_date: string;
  buyer_name: string;
  email: string;
  phone_number: string;
  facebook_name: string | null;
  property_code: string | null;
  property_name: string | null;
  property_type: string | null;
  property_owner_type: 'developer' | 'individual' | null;
  property_owner_name: string | null;
  seller_property_type: string | null;
  seller_property_location: string | null;
  seller_asking_price: number | null;
  created_by_name: string;
  reviewed_by_name: string | null;
  reviewed_at: string | null;
  rejection_reason: string | null;
  assigned_agent_name: string | null;
  can_edit: boolean;
};

export type Agent = { agent_id: number; agent_name: string };
export type ReservationProperty = {
  property_id: number;
  property_code: string;
  property_name: string;
  property_title: string;
  property_type: string;
  list_price: number;
  project_id: number | null;
  assigned_agent_id: number | null;
  developer_name: string | null;
  assigned_agent_name: string | null;
};

export type Reservation = {
  reservation_id: number;
  buyer_id: number;
  property_id: number;
  agent_id: number;
  reservation_date: string;
  reservation_amount: number | null;
  expiry_date: string | null;
  reservation_status: string;
  remarks: string | null;
  buyer_name: string;
  email: string;
  phone_number: string;
  facebook_name: string | null;
  property_code: string;
  property_name: string;
  property_title: string;
  property_type: string;
  project_id: number | null;
  developer_name: string | null;
  assigned_agent_name: string;
};

export type InquirySection = 'overview' | 'new' | 'seller-inquiries' | 'followup' | 'viewings' | 'approvals' | 'reservations' | 'collaborations';

export type ListingOpportunity = {
  client_inquiry_id: number;
  seller_property_type: string;
  seller_property_location: string;
  property_owner_type: 'developer' | 'individual';
  inquiry_date: string;
  primary_agent_name: string;
  request_status: 'none' | 'pending' | 'approved' | 'rejected';
};

export type CollaborationRequest = {
  collaboration_id: number;
  client_inquiry_id: number;
  seller_property_type: string;
  seller_property_location: string;
  requester_name: string;
  requested_at: string;
};

export const isBrokerRole = (role: string) =>
  ['administrator', 'admin', 'broker', 'broker administrator'].includes(role.trim().toLowerCase());

export const isSalesAgentRole = (role: string) => {
  const normalizedRole = role.trim().toLowerCase();
  return normalizedRole.includes('sales') && normalizedRole.includes('agent');
};

export const canCreateInquiry = (role: string) => isBrokerRole(role) || isSalesAgentRole(role);

export const statusLabels: Record<string, string> = {
  new: 'New',
  contacted: 'Contacted',
  viewing_requested: 'Viewing requested',
  viewing_scheduled: 'Viewing scheduled',
  closed: 'Closed',
};

export const viewTitles: Record<InquirySection, { title: string; description: string }> = {
  overview: {
    title: 'Inquiry overview',
    description: 'Review new buyer interest and move each inquiry to the next step.',
  },
  new: {
    title: 'Buyer inquiries',
    description: 'Review approved buyer leads and update the assigned buyer workflow.',
  },
  'seller-inquiries': {
    title: 'Seller inquiries',
    description: 'Review property offers, ownership details, and listing assignment.',
  },
  followup: {
    title: 'Agent follow-up',
    description: 'Keep track of buyer and seller leads already assigned to a JAC Homes agent.',
  },
  viewings: {
    title: 'Viewing requests',
    description: 'Coordinate a viewing request and confirm the schedule with the buyer.',
  },
  approvals: {
    title: 'Inquiry approvals',
    description: 'Review buyer and seller leads before they enter the brokerage workflow.',
  },
  reservations: {
    title: 'Property reservations',
    description: 'Record a buyer reservation against an assigned available property.',
  },
  collaborations: {
    title: 'Listing partnerships',
    description: 'Request to co-list an approved seller property and respond to agent requests on your listings.',
  },
};

export const approvalStatusLabels: Record<Inquiry['approval_status'], string> = {
  pending_review: 'Waiting for broker review',
  approved: 'Approved',
  rejected: 'Rejected',
};

export const displayDate = (date: string) => {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return '—';
  return new Intl.DateTimeFormat('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(parsed);
};
