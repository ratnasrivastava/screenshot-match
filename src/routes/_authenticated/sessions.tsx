import { createFileRoute, Link, useRouter } from '@tanstack/react-router';
import { useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Plus, ArrowUpRight, Trash2, FileText, LoaderCircle } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog';
import { sessionsQuery } from '@/lib/session-queries';
import { deleteSession } from '@/lib/sessions.functions';
import { analysisSchema, canCreateSession } from '@/lib/coach';
import { ResumeViewer } from '@/components/resume-viewer';
import { pageHead } from '@/lib/seo';
export const Route = createFileRoute('/_authenticated/sessions')({
 head: () => pageHead('My sessions','Your saved job gap reports and interview sessions.'),
 loader: ({ context }) => context.queryClient.ensureQueryData(sessionsQuery()),
 pendingComponent: () => <main className="workspace"><div className="interview-loading" role="status"><LoaderCircle className="animate-spin"/><p>Loading your sessions…</p></div></main>,
 component: Sessions,
});
function Sessions() {
 const { data } = useSuspenseQuery(sessionsQuery()); const remove = useServerFn(deleteSession); const qc = useQueryClient(); const router = useRouter(); const [selected,setSelected] = useState<string|null>(null); const [error,setError] = useState(''); const [busy,setBusy] = useState(false);
 async function confirmDelete() { if (!selected) return; setBusy(true); try { await remove({ data: { id: selected } }); await qc.invalidateQueries({ queryKey: ['sessions'] }); await router.invalidate(); setSelected(null); } catch (e) { setError(e instanceof Error ? e.message : 'Could not delete session.'); } finally { setBusy(false); } }
 return <main className="workspace"><Link to="/" className="back-link">Home / Sessions</Link><div className="page-heading"><div><p className="eyebrow">YOUR PREPARATION, IN ONE PLACE</p><h1>My sessions</h1><p className="text-muted-foreground">{data.count} of 10 sessions</p></div><Button disabled={!canCreateSession(data.count)} asChild={canCreateSession(data.count)}>{canCreateSession(data.count) ? <Link to="/new-session"><Plus />New session</Link> : <span>New session</span>}</Button></div>{!canCreateSession(data.count) && <p className="notice">You have 10 sessions. Delete one to add another.</p>}{error && <p role="alert" className="form-error">{error}</p>}<div className="session-list">{data.sessions.map(s => { const a = analysisSchema.safeParse(s.gap_analysis); const gaps = a.success ? a.data.requirements.filter(r=>r.status !== 'Covered').length : 0; return <article className="session-card" key={s.id}><span className="feature-icon"><FileText /></span><Link to="/sessions/$id" params={{ id: s.id }} preload="intent" className="session-card-main"><h2>{s.title}</h2><p>{new Date(s.created_at).toLocaleDateString('en-US',{ month:'short',day:'numeric',year:'numeric' })} <span>·</span> {gaps} gaps</p><p className="session-average">{s.average_score===null ? 'Average score —' : `Average score ${s.average_score.toFixed(1)} / 10`}</p></Link>{s.resume_document&&<ResumeViewer document={s.resume_document} ariaLabel={`View uploaded resume for ${s.title}`}/>}<Button variant="ghost" size="icon" aria-label={`Delete ${s.title}`} onClick={()=>setSelected(s.id)}><Trash2 /></Button><Button variant="ghost" size="icon" asChild><Link to="/sessions/$id" params={{id:s.id}} preload="intent" aria-label={`Open ${s.title}`}><ArrowUpRight /></Link></Button></article>; })}</div>{data.sessions.length === 0 && <div className="empty-state"><span className="feature-icon"><FileText /></span><h2>Your next opportunity starts here.</h2><p>No sessions yet.</p><Button asChild><Link to="/new-session"><Plus /> New session</Link></Button></div>}<AlertDialog open={selected !== null} onOpenChange={o=>{if(!o&&!busy)setSelected(null);}}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete this session?</AlertDialogTitle><AlertDialogDescription>Your resume, job post and gap report for this session will be permanently deleted.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel disabled={busy}>Keep session</AlertDialogCancel><AlertDialogAction disabled={busy} onClick={e=>{e.preventDefault();void confirmDelete();}}>Delete session</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog></main>;
}
