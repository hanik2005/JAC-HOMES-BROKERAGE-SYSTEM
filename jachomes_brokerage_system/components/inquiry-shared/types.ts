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
  inquiry_type: string;
  inquiry_message: string | null;
  inquiry_status: string;
  inquiry_date: string;
  buyer_name: string;
  email: string;
  phone_number: string;
  property_code: string | null;
  property_name: string | null;
  property_type: string | null;
  assigned_agent_name: string | null;
};

export type Agent = { agent_id: number; agent_name: string };
export type InquirySection = 'overview' | 'new' | 'followup' | 'viewings';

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
    title: 'New inquiries',
    description: 'Guest inquiries waiting for an initial response from the brokerage.',
  },
  followup: {
    title: 'Agent follow-up',
    description: 'Keep track of inquiries already in contact with a JAC Homes agent.',
  },
  viewings: {
    title: 'Viewing requests',
    description: 'Coordinate a viewing request and confirm the schedule with the buyer.',
  },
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
