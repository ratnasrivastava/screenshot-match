import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ArrowLeft, ArrowRight, FlaskConical, LoaderCircle, FileText, Briefcase } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { canAnalyze, sampleResume, sampleJob } from '@/lib/coach';
import { analyzeSession } from '@/lib/sessions.functions';
import { pageHead } from '@/lib/seo';
export const Route = createFileRoute('/_authenticated/new-session')({ head: () => pageHead('New session','Compare your resume with a specific job post.'), component: NewSession });
function NewSession() {
 const [resume,setResume] = useState(''); const [job,setJob] = useState(''); const [busy,setBusy] = useState(false); const [error,setError] = useState(''); const analyze = useServerFn(analyzeSession); const navigate = useNavigate(); const qc = useQueryClient();
 async function submit() { setBusy(true);setError(''); try { const result = await analyze({data:{resume,job}}); await qc.invalidateQueries({queryKey:['sessions']}); await navigate({to:'/sessions/$id',params:{id:result.id}}); } catch(e) { setError(e instanceof Error ? e.message : 'The gap report could not be created. Please try again.'); } finally {setBusy(false);} }
 return <main className="workspace"><Link to="/sessions" className="back-link"><ArrowLeft /> My sessions</Link><div className="page-heading"><div><p className="eyebrow">ONE ROLE. A FOCUSED PLAN.</p><h1>Start with the exact job.</h1><p className="text-muted-foreground">Your experience on one side. Your next opportunity on the other.</p></div><Button variant="outline" disabled={busy} onClick={()=>{setResume(sampleResume);setJob(sampleJob);setError('');}}><FlaskConical />Try a sample</Button></div><form onSubmit={e=>{e.preventDefault();void submit();}}><div className="input-grid"><div><label className="document-label" htmlFor="resume"><FileText />Your resume</label><Textarea id="resume" value={resume} disabled={busy} maxLength={60000} onChange={e=>setResume(e.target.value)} placeholder="Paste your resume, including your experience, projects and skills…" className="document-input"/><p className="input-caption">{resume.length} characters <span>200 minimum</span></p></div><div><label className="document-label" htmlFor="job"><Briefcase />The job post</label><Textarea id="job" value={job} disabled={busy} maxLength={60000} onChange={e=>setJob(e.target.value)} placeholder="Paste the job post, including the company, role and requirements…" className="document-input"/><p className="input-caption">{job.length} characters <span>200 minimum</span></p></div></div><div className="submit-row"><p className="text-muted-foreground">Saved privately to your account.</p><Button type="submit" disabled={busy||!canAnalyze(resume,job)}>{busy ? <><LoaderCircle className="animate-spin"/>Reading your resume and the job post</> : <>{error ? 'Retry' : 'Find my gaps'}<ArrowRight /></>}</Button></div>{error && <p role="alert" className="form-error">{error}</p>}</form></main>;
}
