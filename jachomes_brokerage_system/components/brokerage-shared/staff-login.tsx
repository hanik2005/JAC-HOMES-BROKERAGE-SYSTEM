import Image from 'next/image';
import Link from 'next/link';
import type { FormEvent } from 'react';

type StaffLoginProps = {
  message: string;
  signingIn: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export default function StaffLogin({ message, signingIn, onSubmit }: StaffLoginProps) {
  return (
    <main className="workspace-auth-page">
      <div className="auth-picture">
        <div className="auth-picture-shade" />
        <Link className="auth-picture-brand" href="/">
          <Image src="/assets/logo.jpg" alt="JAC Homes Realty" width={447} height={447} />
        </Link>
        <div className="auth-picture-copy">
          <span>JAC HOMES REALTY</span>
          <h1>Making Your Dream Property a Reality</h1>
        </div>
      </div>
      <section className="auth-form-side">
        <Link className="auth-back-link" href="/">← Back to public site</Link>
        <div className="auth-form-wrap">
          <span className="public-eyebrow">STAFF ACCESS</span>
          <h2>Welcome back.</h2>
          <form className="auth-form" onSubmit={onSubmit}>
            <label className="workspace-field">
              <span>Email or username</span>
              <input className="form-control" name="identity" autoComplete="username" required placeholder="name@jachomes.ph" />
            </label>
            <label className="workspace-field">
              <span>Password</span>
              <input className="form-control" name="password" type="password" autoComplete="current-password" required placeholder="Enter your password" />
            </label>
            {message && <p className="auth-error" role="alert">{message}</p>}
            <button className="workspace-primary-button" type="submit" disabled={signingIn}>
              {signingIn ? 'Signing in…' : 'Sign in to brokerage system'}
            </button>
          </form>
          <div className="auth-security-note">
            <span>◈</span>
            <p><b>Private staff access</b><br />Buyer contact details are available to signed-in staff only.</p>
          </div>
        </div>
        <small className="auth-footer">JAC Homes Realty · Brokerage System</small>
      </section>
    </main>
  );
}
