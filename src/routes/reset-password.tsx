import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, LoaderCircle, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { updateRecoveredPassword } from '@/lib/password-reset';
import { pageHead } from '@/lib/seo';

export const Route = createFileRoute('/reset-password')({
  head: () => pageHead('Choose a new password', 'Choose a new password after opening your private account recovery link.'),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    if (hash.get('type') === 'recovery') setReady(true);
    const { data: { subscription } } = supabase.auth.onAuthStateChange(event => {
      if (event === 'PASSWORD_RECOVERY') setReady(true);
    });
    return () => subscription.unsubscribe();
  }, []);

  async function submit() {
    if (!ready) return;
    setBusy(true);
    setError('');
    try {
      await updateRecoveredPassword(password);
      await navigate({ to: '/sessions', replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Your password could not be updated. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return <main className="auth-page">
    <Link to="/auth" className="back-link"><ArrowLeft />Back to log in</Link>
    <span className="auth-page-icon"><ShieldCheck /></span>
    <p className="eyebrow">ACCOUNT RECOVERY</p>
    <h1>Choose a new password.</h1>
    <p className="auth-subtitle">This page is only for the secure recovery link sent to your email.</p>
    <div className="auth-panel">
      {!ready && !error ? <p className="notice" role="status">Open this page from the password reset link in your email.</p> : <form onSubmit={event => { event.preventDefault(); void submit(); }}>
        <label htmlFor="new-password">New password</label>
        <Input id="new-password" type="password" autoComplete="new-password" aria-describedby="reset-password-hint" required value={password} disabled={busy} onChange={event => setPassword(event.target.value)} placeholder="At least 6 characters" />
        <p id="reset-password-hint" className="auth-hint">Use at least 6 characters. Any letters, numbers, or symbols work.</p>
        {error && <p className="form-error" role="alert">{error}</p>}
        <Button type="submit" disabled={busy || !ready} className="auth-submit">{busy ? <LoaderCircle className="animate-spin" /> : null}Update password<ArrowRight /></Button>
      </form>}
    </div>
  </main>;
}
