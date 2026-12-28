'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import StaffLogin from '@/components/inquiry-shared/staff-login';
import useInquiryController from '@/components/inquiry-shared/inquiry-shared-script/use-inquiry-controller';

export default function LoginPage() {
  const page = useInquiryController();
  const router = useRouter();

  useEffect(() => {
    if (page.sessionReady && page.user) router.replace('/overview');
  }, [page.sessionReady, page.user, router]);

  if (!page.sessionReady || page.user) {
    return <main className="workspace-loading"><span className="loading-spinner" />Checking staff sign-in…</main>;
  }

  return <StaffLogin message={page.sessionMessage} signingIn={page.signingIn} onSubmit={page.handleSignIn} />;
}
