import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ArrowLeft, ArrowRight, FlaskConical, LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DocumentInput } from '@/components/document-input';
import type { SavedDocument } from '@/lib/documents';
import { canAnalyze, sampleResume, sampleJob } from '@/lib/coach';
import { analyzeSession } from '@/lib/sessions.functions';
import { pageHead } from '@/lib/seo';
export const Route = createFileRoute('/_authenticated/new-session')({ head: () => pageHead('New session','Compare your resume with a specific job post.'), component: NewSession });
function NewSession() {
 const [resume,setResume] = useState(''); const [job,setJob] = useState(''); const [busy,setBusy] = useState(false); const [error,setError] = useState(''); const analyze = useServerFn(analyzeSession); const navigate = useNavigate(); const qc = useQueryClient();
 const [resumeDocument,setResumeDocument] = useState<SavedDocument|null>(null); const [jobDocument,setJobDocument] = useState<SavedDocument|null>(null);
 const [resumeUploading,setResumeUploading] = useState(false); const [jobUploading,setJobUploading] = useState(false); const locked = busy || resumeUploading || jobUploading;
 async function submit() { if(locked)return;setBusy(true);setError(''); try { const result = await analyze({data:{resume,job,resumeDocument,jobDocument}}); void qc.invalidateQueries({queryKey:['sessions']}); await navigate({to:'/sessions/$id',params:{id:result.id}}); } catch(e) { setError(e instanceof Error ? e.message : 'The gap report could not be created. Please try again.'); } finally {setBusy(false);} }
 return <main className="workspace"><Link to="/sessions" className="back-link"><ArrowLeft /> My sessions</Link><div className="page-heading"><div><p className="eyebrow">ONE ROLE. A FOCUSED PLAN.</p><h1>Start with the exact job.</h1><p className="text-muted-foreground">Your experience on one side. Your next opportunity on the other.</p></div><Button variant="outline" disabled={locked} onClick={()=>{setResume(sampleResume);setJob(sampleJob);setResumeDocument(null);setJobDocument(null);setError('');}}><FlaskConical />Try a sample</Button></div><form onSubmit={e=>{e.preventDefault();void submit();}}><div className="input-grid"><DocumentInput kind="resume" value={resume} onChange={setResume} original={resumeDocument} onDocument={setResumeDocument} disabled={locked} onBusy={setResumeUploading}/><DocumentInput kind="job" value={job} onChange={setJob} original={jobDocument} onDocument={setJobDocument} disabled={locked} onBusy={setJobUploading}/></div><div className="submit-row"><p className="text-muted-foreground">Saved privately to your account.</p><Button type="submit" disabled={locked||!canAnalyze(resume,job)}>{busy ? <><LoaderCircle className="animate-spin"/>Reading your resume and the job post</> : <>{error ? 'Retry' : 'Find my gaps'}<ArrowRight /></>}</Button></div>{error && <p role="alert" className="form-error">{error}</p>}</form></main>;
}
