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
  seller_properties: SellerPropertyOffer[];
  created_by_name: string;
  reviewed_by_name: string | null;
  reviewed_at: string | null;
  rejection_reason: string | null;
  assigned_agent_name: string | null;
  can_edit: boolean;
};

export type SellerPropertyOffer = {
  seller_property_offer_id: number;
  property_name: string | null;
  property_type: string;
  location: string;
  asking_price: number | null;
  listing_property_id: number | null;
  listing_property_code: string | null;
  listing_property_name: string | null;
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
  contract_type: 'contract_to_sell' | 'contract_of_sale' | 'pending' | null;
  contract_price: number | null;
  installment_amount: number | null;
  installment_count: number | null;
  first_payment_due_date: string | null;
  payment_frequency: PaymentFrequency | null;
  second_monthly_payment_day: number | null;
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

export type PaymentScheduleItem = {
  schedule_id: number;
  reservation_id: number;
  installment_number: number;
  due_date: string;
  amount: number;
  amount_paid: number;
  balance_due: number;
  payment_status: 'pending' | 'partial' | 'paid' | 'overdue';
  paid_date: string | null;
  payment_reference: string | null;
  payment_notes: string | null;
  paid_at: string | null;
  buyer_name: string;
  email: string;
  phone_number: string;
  property_code: string;
  property_name: string;
  property_title: string;
  contract_type: 'contract_to_sell' | 'contract_of_sale' | 'pending' | null;
  contract_price: number | null;
  installment_amount: number | null;
  installment_count: number | null;
  payment_frequency: PaymentFrequency | null;
  second_monthly_payment_day: number | null;
  assigned_agent_name: string;
  paid_by_name: string | null;
};

export type PaymentFrequency = 'weekly' | 'biweekly' | 'twice_monthly' | 'monthly';

export type AccountsPayableItem = {
  payable_id: number;
  payee_type: 'seller' | 'developer' | 'vendor' | 'agent' | 'other';
  payee_name: string;
  property_reference: string | null;
  description: string;
  amount_due: number;
  amount_paid: number;
  balance_due: number;
  due_date: string;
  payable_status: 'pending' | 'partial' | 'paid' | 'overdue';
  created_at: string;
  latest_paid_date: string | null;
  latest_payment_reference: string | null;
  latest_payment_notes: string | null;
  paid_by_name: string | null;
  payment_count: number;
};

export type InquirySection = 'dashboard' | 'overview' | 'new' | 'seller-inquiries' | 'approvals' | 'reservations' | 'monthly-pay' | 'accounts-payable' | 'collaborations';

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

export const isAccountingRole = (role: string) => {
  const normalizedRole = role.trim().toLowerCase();
  return normalizedRole.includes('accounting') || normalizedRole.includes('voucher');
};

export const statusLabels: Record<string, string> = {
  new: 'New lead',
  reserved: 'Reserved',
  closed: 'Closed',
};

export const viewTitles: Record<InquirySection, { title: string; description: string }> = {
  dashboard: {
    title: 'Accounting dashboard',
    description: 'Review payment activity and upcoming buyer installments.',
  },
  overview: {
    title: 'Brokerage overview',
    description: 'Review new leads, property reservations, and the team’s next priorities.',
  },
  new: {
    title: 'New leads',
    description: 'Review approved buyer leads and reserve a property when the buyer is ready.',
  },
  'seller-inquiries': {
    title: 'Seller inquiries',
    description: 'Review property offers, ownership details, and listing assignment.',
  },
  approvals: {
    title: 'Inquiry approvals',
    description: 'Review buyer and seller leads before they enter the brokerage workflow.',
  },
  reservations: {
    title: 'Property reservations',
    description: 'Record a buyer reservation against an assigned available property.',
  },
  'monthly-pay': {
    title: 'Payment schedules',
    description: 'Track buyer installments and receipts according to the contract terms.',
  },
  'accounts-payable': {
    title: 'Accounts payable',
    description: 'Track amounts JAC Homes owes to sellers, developers, agents, and vendors.',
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
