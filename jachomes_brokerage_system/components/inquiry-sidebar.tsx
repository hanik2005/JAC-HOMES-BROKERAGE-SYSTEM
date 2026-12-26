'use client';

import Image from 'next/image';
import Link from 'next/link';
import type { InquirySection, StaffUser } from './inquiry-shared/types';

type InquirySidebarProps = {
  activeView: InquirySection;
  user: StaffUser;
  onSignOut: () => void;
};

const navigation: { id: InquirySection; href: string; label: string; icon: string }[] = [
  { id: 'overview', href: '/overview', label: 'Overview', icon: '⌂' },
  { id: 'new', href: '/inquiries', label: 'New inquiries', icon: '✉' },
  { id: 'followup', href: '/followup', label: 'Agent follow-up', icon: '↗' },
  { id: 'viewings', href: '/viewings', label: 'Viewing requests', icon: '▦' },
];

export default function InquirySidebar({
  activeView,
  user,
  onSignOut,
}: InquirySidebarProps) {
  return (
    <aside className="workspace-sidebar">
      <Link className="workspace-brand" href="/" aria-label="JAC Homes Realty public site">
        <Image src="/assets/logo.jpg" alt="" width={447} height={447} />
        <span><b>JAC HOMES REALTY</b><small>BROKERAGE SYSTEM</small></span>
      </Link>

      <span className="sidebar-label">BROKERAGE SYSTEM</span>
      <nav className="workspace-nav" aria-label="Brokerage system sections">
        {navigation.map((item) => (
          <Link
            className={activeView === item.id ? 'active' : ''}
            key={item.id}
            href={item.href}
            aria-current={activeView === item.id ? 'page' : undefined}
          >
            <span className="workspace-nav-icon" aria-hidden="true">{item.icon}</span>
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>

      <div className="workflow-card">
        <span className="workflow-card-mark">↗</span>
        <b>Inquiry workflow</b>
        <span>New lead</span><i />
        <span>Agent follow-up</span><i />
        <span>Viewing coordination</span><i />
        <span>Next steps</span>
      </div>

      <div className="workspace-account">
        <div className="workspace-avatar">{user.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</div>
        <div className="workspace-account-copy"><b>{user.name}</b><small>{user.role}</small></div>
        <button type="button" onClick={onSignOut} aria-label="Sign out">↪</button>
      </div>
    </aside>
  );
}
