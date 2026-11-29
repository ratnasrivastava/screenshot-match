import { Link, useNavigate, useRouter } from '@tanstack/react-router';
import { LogOut, Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Brand } from './brand';
import { useAccount } from './auth-context';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
export function AppHeader() {
 const { user } = useAccount(); const queryClient = useQueryClient(); const navigate = useNavigate(); const router = useRouter(); const [error,setError] = useState(''); const [menuOpen,setMenuOpen] = useState(false);
 async function logout() { await queryClient.cancelQueries(); queryClient.clear(); const result = await supabase.auth.signOut(); if (result.error) { setError('Could not log out. Please try again.'); return; } await router.invalidate(); await navigate({ to: '/auth', replace: true }); }
 return <header className="site-header"><div className="header-inner"><Brand /><Button className="header-menu-toggle" variant="ghost" size="icon" aria-label={menuOpen?'Close navigation':'Open navigation'} aria-expanded={menuOpen} aria-controls="main-navigation" onClick={()=>setMenuOpen(v=>!v)}>{menuOpen?<X/>:<Menu/>}</Button><nav id="main-navigation" className={menuOpen?'mobile-nav-open':''} aria-label="Main navigation" onClick={()=>setMenuOpen(false)}>{user ? <><Button variant="ghost" asChild><Link to="/sessions" preload="intent">My sessions</Link></Button><Button variant="outline" onClick={logout}><LogOut /> <span>Log out</span></Button></> : <><Button variant="ghost" asChild><Link to="/auth">Log in</Link></Button><Button asChild><Link to="/auth">Get started <span aria-hidden="true">↗</span></Link></Button></>}</nav></div>{error && <p role="alert" className="form-error">{error}</p>}</header>;
}
