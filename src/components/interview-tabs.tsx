import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Briefcase, Target, FolderKanban, ArrowRight, Check, RotateCcw, LoaderCircle, History, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StarFeedbackCard } from '@/components/star-feedback-card';
import { VoiceAnswerControls } from '@/components/voice-answer-controls';
import { openInterview, saveInterviewAnswer, redoInterview, evaluateInterviewAnswer } from '@/lib/interviews.functions';
import { interviewProgress, type InterviewMode } from '@/lib/interviews';
import { averageStarScore, pendingFeedbackIndex, readStarFeedback } from '@/lib/star-feedback';
type OpenResult = Awaited<ReturnType<typeof openInterview>>;
type Question = OpenResult['questions'][number];
type HistoryItem = OpenResult['history'][number];
const modes = [
  { mode: 'role', title: 'Role interview', desc: 'Questions tailored to this role', icon: Briefcase },
  { mode: 'gap', title: 'Gap interview', desc: 'Practice your missing & buried areas', icon: Target },
  { mode: 'resume', title: 'Resume interview', desc: 'Deep-dive on your own projects', icon: FolderKanban },
] as const;
export function InterviewTabs({sessionId}:{sessionId:string}) {
 const [mode,setMode] = useState<InterviewMode|undefined>();
 return (
  <section className="interview-section" aria-label="Mock interviews">
   <div className="interview-prompt-heading">
    <p className="eyebrow">MOCK INTERVIEW PRACTICE</p>
    <h2>Want to practice before interview?</h2>
    <p className="text-muted-foreground">Choose an interview mode below. Speak or type your answers and get clear text feedback.</p>
   </div>
   <div className="interview-mode-grid" role="group" aria-label="Interview modes">
    {modes.map(m => {
     const active = mode === m.mode;
     return (
      <Button variant="outline"
       key={m.mode}
       type="button"
       aria-pressed={active}
       onClick={() => setMode(m.mode)}
       className={`interview-mode-btn${active ? ' interview-mode-btn-active' : ''}`}
      >
       <span className="interview-mode-icon"><m.icon /></span>
       <span className="interview-mode-copy">
        <strong>{m.title}</strong>
        <span>{m.desc}</span>
       </span>
      </Button>
     );
    })}
   </div>
   {mode && <InterviewModePanel key={`${sessionId}-${mode}`} sessionId={sessionId} mode={mode} title={modes.find(m => m.mode === mode)?.title ?? 'Interview'} />}
  </section>
 );
}
function InterviewModePanel({sessionId,mode,title}:{sessionId:string;mode:InterviewMode;title:string}) {
 const open = useServerFn(openInterview);const save = useServerFn(saveInterviewAnswer);const redo = useServerFn(redoInterview);const evaluate=useServerFn(evaluateInterviewAnswer);
 const queryClient = useQueryClient(); const openRef = useRef(open);
 useEffect(()=>{openRef.current=open;},[open]);
 const [questions,setQuestions]=useState<Question[]>([]);const [history,setHistory]=useState<HistoryItem[]>([]);const [loading,setLoading]=useState(true);const [saving,setSaving]=useState(false);const [answer,setAnswer]=useState('');const [error,setError]=useState('');const [retryAction,setRetryAction]=useState<'load'|'save'|'redo'|'feedback'>('load');const [retry,setRetry]=useState(0);const [activeIndex,setActiveIndex]=useState(0);const [feedbackIndex,setFeedbackIndex]=useState<number|null>(null);const [showHistory,setShowHistory]=useState(true);
 useEffect(()=>{let active=true;setLoading(true);setError('');void queryClient.fetchQuery({queryKey:['interview',sessionId,mode],queryFn:()=>openRef.current({data:{sessionId,mode}}),staleTime:0,retry:false}).then(result=>{if(!active)return;if(result.state==='busy'){setError('These questions are being prepared in another window. Please wait, then retry.');setRetryAction('load');return;}setQuestions(result.questions);setHistory(result.history);const prog=interviewProgress(result.questions);setFeedbackIndex(null);setActiveIndex(prog.complete?0:prog.index);setAnswer('');}).catch(e=>{if(active){setError(e instanceof Error?e.message:'The interview could not be loaded. Please retry.');setRetryAction('load');}}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[sessionId,mode,queryClient,retry]);
 const current=questions[activeIndex];const feedbackQuestion=feedbackIndex===null?undefined:questions[feedbackIndex];const feedback=feedbackQuestion?readStarFeedback(feedbackQuestion.star_scores):null;const currentPending=!!current && current.answered_at!==null && !readStarFeedback(current.star_scores);const average=averageStarScore(questions);
 const [inputType,setInputType]=useState<'chat'|'voice'>('chat');const [transcript,setTranscript]=useState('');
 async function scoreQuestion(question:Question) {
  let result;
  try {result=await evaluate({data:{sessionId,mode,questionId:question.id,question:question.question,answer:question.answer}});}
  catch {throw new Error('Your answer is saved, but feedback could not be loaded. Please retry.');}
  setQuestions(previous=>previous.map(q=>q.id===question.id?{...q,star_scores:result}:q));
  setHistory(prev=>[{id:crypto.randomUUID(),question_id:question.id,question_index:question.question_index,question:question.question,answer:question.answer,input_type:question.input_type,transcript:question.transcript,star_scores:result,created_at:new Date().toISOString()},...prev]);
  void queryClient.invalidateQueries({queryKey:['sessions']});
  queryClient.removeQueries({queryKey:['interview',sessionId,mode],exact:true});
 }
 async function submit(question=current,index=activeIndex) {
  if(!question||!answer.trim())return;setActiveIndex(index);setSaving(true);setError('');let saved=false;
  try{const result=await save({data:{sessionId,mode,questionId:question.id,answer,inputType,transcript}});saved=true;const updated={...question,answer:answer.trim(),input_type:inputType,transcript:inputType==='voice'?transcript:'',answered_at:result.answered_at,star_scores:{}};setQuestions(previous=>previous.map(q=>q.id===question.id?updated:q));setFeedbackIndex(index);setAnswer('');setInputType('chat');setTranscript('');queryClient.removeQueries({queryKey:['interview',sessionId,mode],exact:true});await scoreQuestion(updated);}
  catch(e){setError(e instanceof Error?e.message:'Your answer could not be saved. Please retry.');setRetryAction(saved?'feedback':'save');}finally{setSaving(false);}
 }
 async function retryFeedback(target=feedbackQuestion??current,targetIndex=feedbackIndex??activeIndex) {if(!target)return;setFeedbackIndex(targetIndex);setSaving(true);setError('');try{await scoreQuestion(target);}catch(e){setError(e instanceof Error?e.message:'Feedback could not be created. Please retry.');setRetryAction('feedback');}finally{setSaving(false);}}
 async function restart() {setSaving(true);setError('');try{await redo({data:{sessionId,mode}});setQuestions(previous=>previous.map(q=>({...q,answer:'',answered_at:null,star_scores:{}})));setFeedbackIndex(null);setActiveIndex(0);setAnswer('');queryClient.removeQueries({queryKey:['interview',sessionId,mode],exact:true});void queryClient.invalidateQueries({queryKey:['sessions']});}catch(e){setError(e instanceof Error?e.message:'The interview could not be restarted. Please retry.');setRetryAction('redo');}finally{setSaving(false);}}
 function continueInterview(){const pending=pendingFeedbackIndex(questions);if(pending>=0){setFeedbackIndex(pending);setError('');return;}const nextIdx=activeIndex<questions.length-1?activeIndex+1:0;setFeedbackIndex(null);setActiveIndex(nextIdx);setAnswer('');setError('');}
 function selectQuestion(idx:number){if(saving)return;setFeedbackIndex(null);setActiveIndex(idx);setAnswer('');setError('');}
 function retryFailed() {if(retryAction==='save')void submit();else if(retryAction==='redo')void restart();else if(retryAction==='feedback')void retryFeedback();else setRetry(n=>n+1);}
 return <div className="interview-panel" data-interview-mode={mode} aria-busy={loading||saving}>
 {loading?<div className="interview-loading" role="status"><LoaderCircle className="animate-spin"/><p>Preparing your {title.toLowerCase()} questions</p></div>:feedbackQuestion?<>
  <div className="interview-heading"><p className="eyebrow">{title.toUpperCase()}</p><span className="interview-count">Question {(feedbackIndex??0)+1} of 5</span></div>
  <div className="interview-step-pills" role="tablist" aria-label="Questions">{questions.map((q,i)=><Button variant="outline" key={q.id} type="button" role="tab" aria-selected={i===(feedbackIndex??activeIndex)} onClick={()=>selectQuestion(i)} className={`interview-step-pill${i===(feedbackIndex??activeIndex)?' interview-step-pill-active':q.answered_at?' interview-step-pill-done':''}`}>Q{i+1}</Button>)}</div>
  <h2 className="interview-question">{feedbackQuestion.question}</h2><p className="evidence-label">YOUR ANSWER</p><p className="interview-saved-answer">{feedbackQuestion.answer}</p>
  {feedback?<><StarFeedbackCard feedback={feedback}/><div className="interview-actions"><Button onClick={continueInterview}>{(feedbackIndex??0)===4?'Back to Question 1':'Next question'}<ArrowRight/></Button></div></>:saving?<div className="interview-loading" role="status"><LoaderCircle className="animate-spin"/><p>Your answer is saved. Preparing feedback…</p></div>:!error?<div className="interview-actions"><p className="text-muted-foreground text-sm">Answer saved. Feedback pending.</p><Button onClick={()=>void retryFeedback()}>Get feedback<ArrowRight/></Button></div>:null}
  {!saving && <form onSubmit={e=>{e.preventDefault();void submit(feedbackQuestion,feedbackIndex??activeIndex);}} className="new-answer-form"><label className="document-label" htmlFor={`new-answer-${mode}`}><Pencil/>Write another answer</label><VoiceAnswerControls key={`retry-${feedbackQuestion.id}`} id={`new-answer-${mode}`} questionId={feedbackQuestion.id} disabled={saving} answer={answer} onAnswer={setAnswer} onMetadata={(type,text)=>{setInputType(type);setTranscript(text);}}/><div className="interview-actions"><span className="text-muted-foreground">{answer.length.toLocaleString()} characters</span><Button type="submit" disabled={saving||!answer.trim()}>{saving?<LoaderCircle className="animate-spin"/>:<ArrowRight/>}Submit & get feedback</Button></div></form>}
 </>:current?<>
  <div className="interview-heading"><div><p className="eyebrow">{title.toUpperCase()}</p>{average!==null&&<p className="text-muted-foreground text-xs mt-1">Average score <strong className="whitespace-nowrap">{average.toFixed(1)} / 10</strong></p>}</div><div className="flex items-center gap-3"><span className="interview-count">Question {activeIndex+1} of 5</span>{history.length>0&&<Button type="button" variant="ghost" size="sm" disabled={saving} onClick={()=>void restart()}><RotateCcw/>Reset</Button>}</div></div>
  <div className="interview-step-pills" role="tablist" aria-label="Questions">{questions.map((q,i)=><Button variant="outline" key={q.id} type="button" role="tab" aria-selected={i===activeIndex} onClick={()=>selectQuestion(i)} className={`interview-step-pill${i===activeIndex?' interview-step-pill-active':q.answered_at?' interview-step-pill-done':''}`}>Q{i+1}</Button>)}</div>
  {current.source_requirement&&<p className="interview-source">From gap: {current.source_requirement}</p>}{current.resume_evidence&&<blockquote className="interview-quote">“{current.resume_evidence}”</blockquote>}<h2 className="interview-question">{current.question}</h2>
  {currentPending&&!saving&&<div className="interview-actions mb-4"><p className="text-muted-foreground text-sm">Your previous answer is waiting for feedback.</p><Button type="button" variant="outline" size="sm" onClick={()=>void retryFeedback(current,activeIndex)}>Get feedback<ArrowRight/></Button></div>}
  <form onSubmit={e=>{e.preventDefault();void submit();}}><label className="document-label" htmlFor={`answer-${mode}`}>Your answer</label><VoiceAnswerControls key={`${current.id}-${activeIndex}`} id={`answer-${mode}`} questionId={current.id} disabled={saving} answer={answer} onAnswer={setAnswer} onMetadata={(type,text)=>{setInputType(type);setTranscript(text);}}/><div className="interview-actions"><span className="text-muted-foreground">{answer.length.toLocaleString()} characters</span><Button type="submit" disabled={saving||!answer.trim()}>{saving?<LoaderCircle className="animate-spin"/>:activeIndex===4?<Check/>:null}Submit & get feedback{activeIndex<4&&!saving&&<ArrowRight/>}</Button></div></form>
 </>:null}
 {error&&<div className="interview-error"><p role="alert" className="form-error">{error}</p><Button variant="outline" disabled={loading||saving} onClick={retryFailed}><RotateCcw/>Retry</Button></div>}
 {!loading&&history.length>0&&<section className="answer-history" aria-label="Answer history">
  <div className="answer-history-header"><h3><History/>Answer history ({history.length})</h3><Button type="button" variant="ghost" size="sm" onClick={()=>setShowHistory(v=>!v)}>{showHistory?'Hide history':'Show history'}</Button></div>
  {showHistory&&<div className="answer-history-list">{history.map(item=>{const score=readStarFeedback(item.star_scores);return <article className="answer-history-item" key={item.id}><div className="answer-history-meta"><p className="eyebrow">QUESTION {item.question_index+1} OF 5</p><span>{new Date(item.created_at).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}</span></div><h4>{item.question}</h4><p className="evidence-label">SAVED ANSWER</p><p className="interview-saved-answer">{item.answer}</p>{score&&<StarFeedbackCard feedback={score}/>}</article>;})}</div>}
 </section>}
 </div>;
}
