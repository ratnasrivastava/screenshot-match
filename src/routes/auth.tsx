import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useState, useEffect } from 'react';
import { LoaderCircle, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable';
import { useAccount } from '@/components/auth-context';
import { pageHead } from '@/lib/seo';
export const Route = createFileRoute('/auth')({ head: () => pageHead('Continue with Google','Sign in with Google to save your private Resume-To-Interview Coach preparation sessions.'), component: Auth });
function GoogleMark() {return <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>;}
export function Auth() {
 const [error,setError] = useState('');
 const [busy,setBusy] = useState(false);
 const {user} = useAccount();
 const navigate = useNavigate();
 useEffect(()=>{if(user)void navigate({to:'/sessions',replace:true});},[user,navigate]);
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
 return <main className="auth-page"><p className="eyebrow">YOUR NEXT OPPORTUNITY STARTS HERE</p><h1>Your next chapter.</h1><p className="auth-subtitle">One job. A clearer picture. Your own preparation.</p><div className="auth-panel">{error&&<p className="form-error" role="alert">{error}</p>}<Button variant="google" disabled={busy} aria-busy={busy} onClick={google} className="auth-provider"><GoogleMark />Continue with Google{busy&&<LoaderCircle className="animate-spin" aria-hidden="true"/>}</Button></div><p className="auth-privacy"><ShieldCheck />Your sessions are private to you.</p></main>;
}
