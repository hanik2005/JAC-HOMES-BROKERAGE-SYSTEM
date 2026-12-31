'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import BrokerageSidebar from '@/components/brokerage-sidebar';
import InquiryCreateDialog from './inquiry-create-dialog';
import ReservationCreateDialog from './reservation-create-dialog';
import PortalTopbar from './portal-topbar';
import { canCreateInquiry, isAccountingRole, type Agent, type InquirySection, type StaffUser } from './brokerage-scripts/types';

type InquirySectionLayoutProps = {
  section: InquirySection;
  title: string;
  description: string;
  user: StaffUser;
  agents?: Agent[];
  message: string;
  loading: boolean;
  onRefresh?: () => void;
  onSignOut: () => void;
  children: ReactNode;
  allowAccounting?: boolean;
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
  allowAccounting = false,
}: InquirySectionLayoutProps) {
  const [createDialog, setCreateDialog] = useState<'seller' | 'reservation' | null>(null);
  const router = useRouter();
  const accounting = isAccountingRole(user.role);
  const sectionAllowed = canCreateInquiry(user.role) || (allowAccounting && accounting);

  useEffect(() => {
    if (accounting && !['dashboard', 'monthly-pay', 'accounts-payable'].includes(section)) router.replace('/dashboard');
  }, [accounting, router, section]);

  if (!sectionAllowed) {
    if (accounting) {
      return <main className="workspace-loading"><span className="loading-spinner" />Opening accounting dashboardâ€¦</main>;
    }
    return <main className="workspace-access-denied">This brokerage workspace is available to Administrator and Sales Agent accounts.</main>;
  }

  return (
    <main className="workspace-app">
      <BrokerageSidebar activeView={section} user={user} onSignOut={onSignOut} />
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
            {onRefresh && (
              <button className="workspace-refresh-button" type="button" onClick={onRefresh} disabled={loading}>
                <span aria-hidden="true">↻</span> {loading ? 'Refreshing' : 'Refresh'}
              </button>
            )}
            </div>
          </section>
          {message && <div className="workspace-error-banner" role="alert">{message}</div>}
          {children}
          <footer className="workspace-footer"><span>JAC Homes Realty · Brokerage system</span><span>{section === 'seller-inquiries' ? 'Seller property leads' : 'Brokerage management'}</span></footer>
        </div>
      </div>
      {createDialog === 'seller' && <InquiryCreateDialog user={user} agents={agents} onClose={() => setCreateDialog(null)} onCreated={() => onRefresh?.()} />}
      {createDialog === 'reservation' && <ReservationCreateDialog user={user} onClose={() => setCreateDialog(null)} onCreated={() => onRefresh?.()} />}
    </main>
  );
}
