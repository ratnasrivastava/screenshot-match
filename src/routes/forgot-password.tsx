import { createFileRoute, Link } from '@tanstack/react-router';
import { useState } from 'react';
import { ArrowLeft, ArrowRight, LoaderCircle, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { requestPasswordReset } from '@/lib/password-reset';
import { pageHead } from '@/lib/seo';

export const Route = createFileRoute('/forgot-password')({
  head: () => pageHead('Forgot password', 'Request a private password reset link for your Resume-To-Interview Coach account.'),
  component: ForgotPassword,
});

function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  async function submit() {
    setBusy(true);
    setError('');
    try {
      await requestPasswordReset(email, window.location.origin);
      setSent(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The reset email could not be sent. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return <main className="auth-page">
    <Link to="/auth" className="back-link"><ArrowLeft />Back to log in</Link>
    <span className="auth-page-icon"><Mail /></span>
    <p className="eyebrow">ACCOUNT RECOVERY</p>
    <h1>Reset your password.</h1>
    <p className="auth-subtitle">Enter your account email and we’ll send you a secure reset link.</p>
    <div className="auth-panel">
      {sent ? <div className="notice" role="status">Check your email for a password reset link. You can close this page.</div> : <form onSubmit={event => { event.preventDefault(); void submit(); }}>
        <label htmlFor="reset-email">Email</label>
        <Input id="reset-email" type="email" autoComplete="email" required value={email} disabled={busy} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" />
        {error && <p className="form-error" role="alert">{error}</p>}
        <Button type="submit" disabled={busy} className="auth-submit">{busy ? <LoaderCircle className="animate-spin" /> : null}Send reset link<ArrowRight /></Button>
      </form>}
    </div>
  </main>;
}
