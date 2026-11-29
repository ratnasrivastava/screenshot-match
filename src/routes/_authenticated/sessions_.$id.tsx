import { createFileRoute, Link } from '@tanstack/react-router';
import { useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useState } from 'react';
import { ArrowLeft, Pencil, Check, X, LoaderCircle, ChevronDown } from 'lucide-react';
import { InterviewTabs } from '@/components/interview-tabs';
import { ResumeViewer } from '@/components/resume-viewer';
import { TailorResumeSection } from '@/components/tailor-resume-section';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { sessionQuery } from '@/lib/session-queries';
import { renameSession, saveGapResponses } from '@/lib/sessions.functions';
import type { GapResponses } from '@/lib/coach';
import { pageHead } from '@/lib/seo';
export const Route = createFileRoute('/_authenticated/sessions_/$id')({
 head: () => pageHead('Gap report','Requirements, resume tailoring, and interview practice for your target role.'),
 loader: ({context,params})=>context.queryClient.ensureQueryData(sessionQuery(params.id)),
 pendingComponent: () => <main className="workspace report-workspace"><div className="interview-loading" role="status"><LoaderCircle className="animate-spin"/><p>Loading your session…</p></div></main>,
 component: GapReport,
});
function GapReport() {
 const [showGap,setShowGap] = useState(true);
 const {id} = Route.useParams(); const {data} = useSuspenseQuery(sessionQuery(id)); const rename = useServerFn(renameSession); const saveResponses = useServerFn(saveGapResponses); const qc = useQueryClient(); const [editing,setEditing] = useState(false); const [title,setTitle] = useState(data.title); const [error,setError] = useState(''); const [busy,setBusy] = useState(false); const [responses,setResponses] = useState<GapResponses>(data.gap_responses); const requirements = data.gap_analysis.requirements; const covered = requirements.filter(r=>r.status==='Covered').length;
 async function save() {setBusy(true);try {await rename({data:{id,title}}); await Promise.all([qc.invalidateQueries({queryKey:['session',id]}),qc.invalidateQueries({queryKey:['sessions']})]);setEditing(false);}catch(e){setError(e instanceof Error?e.message:'Could not save title.');}finally{setBusy(false);}}
 async function persistResponses(next: GapResponses) {
  try { await saveResponses({ data: { id, responses: next } }); } catch { /* saved again on tailor */ }
 }
 function chooseFollowup(index: number, answer: 'yes' | 'no') {
  const key = String(index);
  const existing = responses[key];
  const next: GapResponses = { ...responses, [key]: { answer, detail: answer === 'yes' ? (existing?.detail ?? '') : '' } };
  setResponses(next);
  void persistResponses(next);
 }
 function updateDetail(index: number, detail: string) {
  const key = String(index);
  setResponses(prev => ({ ...prev, [key]: { answer: 'yes', detail } }));
 }
 return <main className="workspace report-workspace"><Link to="/sessions" preload="intent" className="back-link"><ArrowLeft />My sessions</Link><p className="eyebrow">YOUR JOB, YOUR PREPARATION</p><div className="report-title">{editing ? <form onSubmit={e=>{e.preventDefault();void save();}} className="title-form"><Input aria-label="Session title" value={title} onChange={e=>setTitle(e.target.value)} maxLength={160} autoFocus/><Button size="icon" aria-label="Save title" disabled={busy||!title.trim()}><Check /></Button><Button type="button" variant="ghost" size="icon" aria-label="Cancel editing" onClick={()=>{setEditing(false);setTitle(data.title);}}><X /></Button></form> : <><h1>{data.title}</h1><Button size="icon" variant="ghost" aria-label="Edit session title" onClick={()=>setEditing(true)}><Pencil /></Button></>}</div><div className="session-document-actions"><ResumeViewer document={data.resume_document} resumeText={data.resume_text} label="View original resume" ariaLabel="View original resume"/></div>{error&&<p role="alert" className="form-error">{error}</p>}<div className="section-toggle-heading mt-6"><h2>Gap analysis</h2><Button type="button" size="icon" variant="ghost" aria-expanded={showGap} aria-controls="gap-analysis-content" aria-label={showGap?'Collapse gap analysis':'Show gap analysis'} title={showGap?'Collapse gap analysis':'Show gap analysis'} onClick={()=>setShowGap(v=>!v)}><ChevronDown className={showGap?'':'-rotate-90'}/></Button></div><div id="gap-analysis-content" hidden={!showGap}><section className="report-summary"><p className="eyebrow">GAP REPORT</p><h2>{covered} of {requirements.length} job requirements are clearly covered.</h2><div className="coverage-track" aria-hidden="true">{requirements.map((r,i)=><span key={i} className={`coverage-segment status-${r.status.toLowerCase()}`}/>)}</div><div className="legend"><span><i className="dot-covered"/>Covered</span><span><i className="dot-buried"/>Buried</span><span><i className="dot-missing"/>Missing</span></div></section><div className="requirement-list">{requirements.map((r,i)=>{const resp=responses[String(i)];const isMissing=r.status==='Missing';const isBuried=r.status==='Buried';return <article className="requirement" key={i}><div className="requirement-heading"><h3>{r.requirement}</h3><span className={`status-badge status-${r.status.toLowerCase()}`}>{r.status}</span></div><p className="evidence-label">RESUME EVIDENCE</p><p className="resume-evidence">{r.resume_evidence === 'none' ? 'No evidence found' : r.resume_evidence}</p>{(isMissing||isBuried)&&<div className="gap-followup"><p className="gap-followup-question">{isMissing?'Have you worked on this?':'Do you want to highlight this?'}</p><div className="gap-followup-actions" role="group" aria-label={isMissing?`Have you worked on ${r.requirement}?`:`Do you want to highlight ${r.requirement}?`}><Button type="button" size="sm" variant={resp?.answer==='yes'?'default':'outline'} aria-pressed={resp?.answer==='yes'} onClick={()=>chooseFollowup(i,'yes')}>Yes</Button><Button type="button" size="sm" variant={resp?.answer==='no'?'default':'outline'} aria-pressed={resp?.answer==='no'} onClick={()=>chooseFollowup(i,'no')}>No</Button></div>{resp?.answer==='yes'&&<div className="gap-followup-detail"><label htmlFor={`gap-detail-${i}`}>{isMissing?'Can you tell me one project or task and where you worked on this?':'Tell me about the project where you used this.'}</label><Textarea id={`gap-detail-${i}`} value={resp.detail} maxLength={4000} rows={3} onChange={e=>updateDetail(i,e.target.value)} onBlur={()=>void persistResponses(responses)} placeholder={isMissing?'Describe the project or task and the role/company where you did it…':'Describe the project and outcome you want to highlight…'}/></div>}</div>}</article>;})}</div></div><TailorResumeSection sessionId={id} responses={responses} initialTailored={data.tailored_resume} originalDocument={data.resume_document} initialDocument={data.tailored_document}/><InterviewTabs sessionId={id}/></main>;
}
