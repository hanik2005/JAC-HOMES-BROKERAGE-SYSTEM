'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { isAccountingRole, isBrokerRole, isSalesAgentRole, type StaffUser } from './brokerage-shared/brokerage-scripts/types';
import { masterFileNavigation } from '@/api_func_js/master-files';

type BrokerageSidebarProps = {
  activeView: string;
  user: StaffUser;
  onSignOut: () => void;
};

export default function BrokerageSidebar({ activeView, user, onSignOut }: BrokerageSidebarProps) {
  const accounting = isAccountingRole(user.role);
  const broker = isBrokerRole(user.role);
  const activeInquiryPage = ['new', 'seller-inquiries', 'approvals', 'collaborations'].includes(activeView);
  const [inquiriesOpen, setInquiriesOpen] = useState(activeInquiryPage);
  const [masterFilesOpen, setMasterFilesOpen] = useState(activeView.startsWith('master-files:'));
  const inquiryLinks: { id: string; href: string; label: string }[] = [
    { id: 'new', href: '/inquiries', label: 'New leads' },
    { id: 'seller-inquiries', href: '/seller-inquiries', label: 'Seller leads' },
    ...(isBrokerRole(user.role) ? [{ id: 'approvals' as const, href: '/approvals', label: 'Broker approvals' }] : []),
    ...(isSalesAgentRole(user.role) || broker ? [{ id: 'collaborations' as const, href: '/collaborations', label: 'Listing partnerships' }] : []),
  ];

  return (
    <aside className="workspace-sidebar">
      <Link className="workspace-brand" href="/" aria-label="JAC Homes Realty public site">
        <Image src="/assets/logo.jpg" alt="" width={447} height={447} />
        <span><b>JAC HOMES REALTY</b><small>BROKERAGE SYSTEM</small></span>
      </Link>

      <span className="sidebar-label">BROKERAGE SYSTEM</span>
      <nav className="workspace-nav" aria-label="Brokerage system sections">
        {accounting ? (
          <>
            <Link className={activeView === 'dashboard' ? 'active' : ''} href="/dashboard" aria-current={activeView === 'dashboard' ? 'page' : undefined}>
              <span className="workspace-nav-icon" aria-hidden="true">⌂</span><span>Dashboard</span>
            </Link>
            <Link className={activeView === 'monthly-pay' ? 'active' : ''} href="/monthly-pay" aria-current={activeView === 'monthly-pay' ? 'page' : undefined}>
              <span className="workspace-nav-icon" aria-hidden="true">₱</span><span>Payment schedules</span>
            </Link>
            <Link className={activeView === 'accounts-payable' ? 'active' : ''} href="/accounts-payable" aria-current={activeView === 'accounts-payable' ? 'page' : undefined}>
              <span className="workspace-nav-icon" aria-hidden="true">⇄</span><span>Accounts payable</span>
            </Link>
          </>
        ) : (
          <>
            <Link className={activeView === 'overview' ? 'active' : ''} href="/overview" aria-current={activeView === 'overview' ? 'page' : undefined}>
              <span className="workspace-nav-icon" aria-hidden="true">⌂</span><span>Overview</span>
            </Link>

            <div className={`workspace-nav-group ${activeInquiryPage ? 'active' : ''}`}>
              <button
                className={activeInquiryPage ? 'active' : ''}
                type="button"
                aria-expanded={inquiriesOpen}
                aria-controls="brokerage-inquiry-links"
                onClick={() => setInquiriesOpen((open) => !open)}
              >
                <span className="workspace-nav-icon" aria-hidden="true">✉</span><span>Inquiries</span><span className="workspace-nav-chevron" aria-hidden="true">{inquiriesOpen ? '⌃' : '⌄'}</span>
              </button>
              {inquiriesOpen && (
                <div className="workspace-subnav" id="brokerage-inquiry-links">
                  {inquiryLinks.map((item) => (
                    <Link
                      className={activeView === item.id ? 'active' : ''}
                      key={item.id}
                      href={item.href}
                      aria-current={activeView === item.id ? 'page' : undefined}
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <Link className={activeView === 'reservations' ? 'active' : ''} href="/reservations" aria-current={activeView === 'reservations' ? 'page' : undefined}>
              <span className="workspace-nav-icon" aria-hidden="true">▣</span><span>Reservations</span>
            </Link>
            <Link className={activeView === 'monthly-pay' ? 'active' : ''} href="/monthly-pay" aria-current={activeView === 'monthly-pay' ? 'page' : undefined}>
              <span className="workspace-nav-icon" aria-hidden="true">₱</span><span>Payment schedules</span>
            </Link>

            {broker && (
              <div className={`workspace-nav-group ${activeView.startsWith('master-files:') ? 'active' : ''}`}>
                <button
                  className={activeView.startsWith('master-files:') ? 'active' : ''}
                  type="button"
                  aria-expanded={masterFilesOpen}
                  aria-controls="brokerage-master-files"
                  onClick={() => setMasterFilesOpen((open) => !open)}
                >
                  <span className="workspace-nav-icon" aria-hidden="true">▤</span><span>Master files</span><span className="workspace-nav-chevron" aria-hidden="true">{masterFilesOpen ? '⌃' : '⌄'}</span>
                </button>
                {masterFilesOpen && (
                  <div className="workspace-subnav" id="brokerage-master-files">
                    {masterFileNavigation.map((item) => (
                      <Link
                        key={item.key}
                        className={activeView === `master-files:${item.key}` ? 'active' : ''}
                        href={item.href}
                        aria-current={activeView === `master-files:${item.key}` ? 'page' : undefined}
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </nav>

      <div className="workspace-account">
        <div className="workspace-avatar">{user.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</div>
        <div className="workspace-account-copy"><b>{user.name}</b><small>{user.role}</small></div>
        <button className="workspace-logout-button" type="button" onClick={onSignOut}>Logout</button>
      </div>
    </aside>
  );
}
