import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useState, useEffect } from 'react';
import { ArrowRight, LoaderCircle, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { isWeakPasswordError } from '@/lib/auth-errors';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable';
import { useAccount } from '@/components/auth-context';
import { pageHead } from '@/lib/seo';
export const Route = createFileRoute('/auth')({ head: () => pageHead('Log in or sign up','Log in or create your Resume-To-Interview Coach account with email and password or Google to save private preparation sessions.'), component: Auth });
function GoogleMark() {return <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>;}
export function Auth() {
 const [mode,setMode] = useState('login');
 const [email,setEmail] = useState('');
 const [password,setPassword] = useState('');
 const [message,setMessage] = useState('');
 const [error,setError] = useState('');
 const [busy,setBusy] = useState(false);
 const {user} = useAccount();
 const navigate = useNavigate();
 useEffect(()=>{if(user)void navigate({to:'/sessions',replace:true});},[user,navigate]);
 async function submit() {
  if(busy)return;
  setBusy(true);setError('');setMessage('');
  try {
   const result=mode==='signup'
    ? await supabase.auth.signUp({email:email.trim(),password,options:{emailRedirectTo:`${window.location.origin}/auth`}})
    : await supabase.auth.signInWithPassword({email:email.trim(),password});
   if(result.error){setError(mode==='signup'&&isWeakPasswordError(result.error)?'Choose a unique password of at least 6 characters, preferably a longer phrase of unrelated words. Avoid common or breached passwords.':result.error.message);return;}
   if(!result.data.session){setMessage('Your account needs email confirmation. Check your inbox before logging in.');return;}
   await navigate({to:'/sessions',replace:true});
  }catch{setError('Could not connect. Please try again.');}
  finally{setBusy(false);}
 }
 async function google() {
  if(busy)return;
  setBusy(true);setError('');
  try {
   const result=await lovable.auth.signInWithOAuth('google',{redirect_uri:`${window.location.origin}/auth`});
   if(result.error){setError(result.error.message);return;}
   if(result.redirected)return;
   const verified=await supabase.auth.getUser();
   if(verified.error || !verified.data.user){setError('Google sign-in did not finish. Please try again.');return;}
   await navigate({to:'/sessions',replace:true});
  }catch{setError('Google sign-in could not be completed. Please try again.');}
  finally{setBusy(false);}
 }
 return <main className="auth-page"><p className="eyebrow">YOUR NEXT OPPORTUNITY STARTS HERE</p><h1>{mode==='login'?'Welcome back.':'Prepare with a purpose.'}</h1><p className="auth-subtitle">One job. A clearer picture. Your own preparation.</p><div className="auth-panel"><Tabs value={mode} onValueChange={v=>{setMode(v);setError('');setMessage('');}}><TabsList className="auth-tabs"><TabsTrigger value="login" disabled={busy}>Log in</TabsTrigger><TabsTrigger value="signup" disabled={busy}>Sign up</TabsTrigger></TabsList></Tabs><form onSubmit={e=>{e.preventDefault();void submit();}}><label htmlFor="email">Email</label><Input id="email" type="email" autoComplete="email" required value={email} disabled={busy} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/><label htmlFor="password">Password</label><Input id="password" type="password" autoComplete={mode==='login'?'current-password':'new-password'} aria-describedby={mode==='signup'?'password-hint':undefined} required value={password} disabled={busy} onChange={e=>setPassword(e.target.value)} placeholder={mode==='signup'?'Choose a unique password':'Your password'}/>{mode==='signup'&&<p id="password-hint" className="auth-hint">Use at least 6 characters; a longer phrase of unrelated words is recommended. Letters, numbers, and symbols are allowed. Common or breached passwords are not accepted.</p>}{mode==='login'&&<div className="auth-forgot"><Link to="/forgot-password">Forgot password?</Link></div>}{error&&<p className="form-error" role="alert">{error}</p>}{message&&<p className="notice" role="status">{message}</p>}<Button type="submit" disabled={busy} className="auth-submit">{busy&&<LoaderCircle className="animate-spin"/>}{mode==='login'?'Log in':'Create account'}<ArrowRight /></Button></form><div className="auth-divider"><span>or</span></div><Button variant="google" disabled={busy} onClick={google} className="auth-provider"><GoogleMark />Continue with Google</Button></div><p className="auth-privacy"><ShieldCheck />Your sessions are private to you.</p></main>;
}
