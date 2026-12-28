import Link from 'next/link';
import type { StaffUser } from './inquiry-shared-script/types';

type PortalTopbarProps = {
  user: StaffUser;
  title: string;
};

export default function PortalTopbar({ user, title }: PortalTopbarProps) {
  const initials = user.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase();

  return (
    <header className="workspace-topbar">
      <div className="workspace-breadcrumb"><Link href="/">JAC Homes Realty</Link><span>/</span><b>{title}</b></div>
      <div className="workspace-topbar-actions">
        <span className="online-indicator"><i /> Staff portal</span>
        <Link href="/" className="workspace-public-link">View public site ↗</Link>
        <div className="workspace-top-avatar">{initials}</div>
      </div>
    </header>
  );
}
