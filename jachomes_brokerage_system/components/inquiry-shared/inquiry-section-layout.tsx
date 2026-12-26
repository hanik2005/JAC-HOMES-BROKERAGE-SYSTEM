import type { ReactNode } from 'react';
import InquirySidebar from '@/components/inquiry-sidebar';
import PortalTopbar from './portal-topbar';
import type { InquirySection, StaffUser } from './types';

type InquirySectionLayoutProps = {
  section: InquirySection;
  title: string;
  description: string;
  user: StaffUser;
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
  message,
  loading,
  onRefresh,
  onSignOut,
  children,
}: InquirySectionLayoutProps) {
  return (
    <main className="workspace-app">
      <InquirySidebar activeView={section} user={user} onSignOut={onSignOut} />
      <div className="workspace-main">
        <PortalTopbar user={user} title={title} />
        <div className={`workspace-content section-${section}`}>
          <section className="workspace-heading">
            <div>
              <span className="workspace-eyebrow">BUYER RELATIONSHIPS</span>
              <h1>{title}</h1>
              <p>{description}</p>
            </div>
            <button className="workspace-refresh-button" type="button" onClick={onRefresh} disabled={loading}>
              <span aria-hidden="true">↻</span> {loading ? 'Refreshing' : 'Refresh'}
            </button>
          </section>
          {message && <div className="workspace-error-banner" role="alert">{message}</div>}
          {children}
          <footer className="workspace-footer"><span>JAC Homes Realty · Brokerage system</span><span>Buyer inquiry management</span></footer>
        </div>
      </div>
    </main>
  );
}
