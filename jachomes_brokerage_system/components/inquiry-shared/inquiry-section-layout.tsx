'use client';

import { useState, type ReactNode } from 'react';
import InquirySidebar from '@/components/inquiry-sidebar';
import InquiryCreateDialog from './inquiry-create-dialog';
import ReservationCreateDialog from './reservation-create-dialog';
import PortalTopbar from './portal-topbar';
import { canCreateInquiry, type Agent, type InquirySection, type StaffUser } from './inquiry-shared-script/types';

type InquirySectionLayoutProps = {
  section: InquirySection;
  title: string;
  description: string;
  user: StaffUser;
  agents?: Agent[];
  message: string;
  loading: boolean;
  onRefresh: () => void;
  onSignOut: () => void;
  children: ReactNode;
};

export default function InquirySectionLayout({
  section,
  title,
  description,
  user,
  agents = [],
  message,
  loading,
  onRefresh,
  onSignOut,
  children,
}: InquirySectionLayoutProps) {
  const [createDialog, setCreateDialog] = useState<'seller' | 'reservation' | null>(null);

  if (!canCreateInquiry(user.role)) {
    return <main className="workspace-access-denied">Accounting Officer accounts are reserved for voucher work. Inquiry management is available to Administrator and Sales Agent accounts.</main>;
  }

  return (
    <main className="workspace-app">
      <InquirySidebar activeView={section} user={user} onSignOut={onSignOut} />
      <div className="workspace-main">
        <PortalTopbar user={user} title={title} />
        <div className={`workspace-content section-${section}`}>
          <section className="workspace-heading">
            <div>
              <span className="workspace-eyebrow">CLIENT RELATIONSHIPS</span>
              <h1>{title}</h1>
              <p>{description}</p>
            </div>
            <div className="workspace-heading-actions">
            {section === 'seller-inquiries' && canCreateInquiry(user.role) && (
              <button className="workspace-secondary-button" type="button" onClick={() => setCreateDialog('seller')}>
                + Add seller lead
              </button>
            )}
            {canCreateInquiry(user.role) && ['overview', 'new', 'reservations'].includes(section) && (
              <button className="workspace-primary-button" type="button" onClick={() => setCreateDialog('reservation')}>
                + Record reservation
              </button>
            )}
            <button className="workspace-refresh-button" type="button" onClick={onRefresh} disabled={loading}>
              <span aria-hidden="true">↻</span> {loading ? 'Refreshing' : 'Refresh'}
            </button>
            </div>
          </section>
          {message && <div className="workspace-error-banner" role="alert">{message}</div>}
          {children}
          <footer className="workspace-footer"><span>JAC Homes Realty · Brokerage system</span><span>{section === 'seller-inquiries' ? 'Seller property leads' : 'Buyer inquiry management'}</span></footer>
        </div>
      </div>
      {createDialog === 'seller' && <InquiryCreateDialog user={user} agents={agents} onClose={() => setCreateDialog(null)} onCreated={onRefresh} />}
      {createDialog === 'reservation' && <ReservationCreateDialog user={user} onClose={() => setCreateDialog(null)} onCreated={onRefresh} />}
    </main>
  );
}
