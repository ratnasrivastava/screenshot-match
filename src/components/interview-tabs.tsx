import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Code2, Target, FolderKanban, ArrowRight, Check, RotateCcw, LoaderCircle } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { StarFeedbackCard } from '@/components/star-feedback-card';
import { VoiceAnswerControls } from '@/components/voice-answer-controls';
import { openInterview, saveInterviewAnswer, redoInterview, evaluateInterviewAnswer } from '@/lib/interviews.functions';
import { interviewProgress, type InterviewMode } from '@/lib/interviews';
import { averageStarScore, pendingFeedbackIndex, readStarFeedback } from '@/lib/star-feedback';
type Question = Awaited<ReturnType<typeof openInterview>>['questions'][number];
const modes = [{mode:'role',title:'Role interview',icon:Code2},{mode:'gap',title:'Gap interview',icon:Target},{mode:'resume',title:'Resume interview',icon:FolderKanban}] as const;
export function InterviewTabs({sessionId}:{sessionId:string}) {
 const [mode,setMode] = useState<InterviewMode|undefined>();
 return <section className="interview-section"><Tabs value={mode ?? ''} onValueChange={value=>{if(value==='role'||value==='gap'||value==='resume')setMode(value);}} activationMode="manual"><TabsList className="interview-tabs" aria-label="Interview modes">{modes.map(m=><TabsTrigger key={m.mode} value={m.mode}><m.icon/><span>{m.title}</span></TabsTrigger>)}</TabsList>{modes.map(m=><TabsContent key={m.mode} value={m.mode}>{mode===m.mode&&<InterviewModePanel key={`${sessionId}-${m.mode}`} sessionId={sessionId} mode={m.mode} title={m.title}/>}</TabsContent>)}</Tabs></section>;
}
function InterviewModePanel({sessionId,mode,title}:{sessionId:string;mode:InterviewMode;title:string}) {
 const open = useServerFn(openInterview);const save = useServerFn(saveInterviewAnswer);const redo = useServerFn(redoInterview);const evaluate=useServerFn(evaluateInterviewAnswer);
 const queryClient = useQueryClient(); const openRef = useRef(open);
 useEffect(()=>{openRef.current=open;},[open]);
 const [questions,setQuestions]=useState<Question[]>([]);const [loading,setLoading]=useState(true);const [saving,setSaving]=useState(false);const [answer,setAnswer]=useState('');const [error,setError]=useState('');const [retryAction,setRetryAction]=useState<'load'|'save'|'redo'|'feedback'>('load');const [retry,setRetry]=useState(0);const [feedbackIndex,setFeedbackIndex]=useState<number|null>(null);
 useEffect(()=>{let active=true;setLoading(true);setError('');void queryClient.fetchQuery({queryKey:['interview',sessionId,mode],queryFn:()=>openRef.current({data:{sessionId,mode}}),staleTime:0,retry:false}).then(result=>{if(!active)return;if(result.state==='busy'){setError('These questions are being prepared in another window. Please wait, then retry.');setRetryAction('load');return;}setQuestions(result.questions);const next=result.questions.find(q=>q.answered_at===null);setAnswer(next?.answer??'');const pending=pendingFeedbackIndex(result.questions);setFeedbackIndex(pending>=0?pending:null);}).catch(e=>{if(active){setError(e instanceof Error?e.message:'The interview could not be loaded. Please retry.');setRetryAction('load');}}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[sessionId,mode,queryClient,retry]);
 const progress=interviewProgress(questions);const current=questions[progress.index];const feedbackQuestion=feedbackIndex===null?undefined:questions[feedbackIndex];const feedback=feedbackQuestion?readStarFeedback(feedbackQuestion.star_scores):null;const average=averageStarScore(questions);
 const [inputType,setInputType]=useState<'chat'|'voice'>('chat');const [transcript,setTranscript]=useState('');
 async function scoreQuestion(question:Question) {
  let result;
  try {result=await evaluate({data:{sessionId,mode,questionId:question.id,question:question.question,answer:question.answer}});}
  catch {throw new Error('Your answer is saved, but feedback could not be loaded. Please retry.');}
  setQuestions(previous=>previous.map(q=>q.id===question.id?{...q,star_scores:result}:q));
  await queryClient.invalidateQueries({queryKey:['sessions']});
  queryClient.removeQueries({queryKey:['interview',sessionId,mode],exact:true});
 }
 async function submit() {
  if(!current||!answer.trim())return;setSaving(true);setError('');let saved=false;
  try{const result=await save({data:{sessionId,mode,questionId:current.id,answer,inputType,transcript}});saved=true;const updated={...current,answer:answer.trim(),input_type:inputType,transcript:inputType==='voice'?transcript:'',answered_at:result.answered_at};setQuestions(previous=>previous.map(q=>q.id===current.id?updated:q));setFeedbackIndex(progress.index);setAnswer('');setInputType('chat');setTranscript('');queryClient.removeQueries({queryKey:['interview',sessionId,mode],exact:true});await scoreQuestion(updated);}
  catch(e){setError(e instanceof Error?e.message:'Your answer could not be saved. Please retry.');setRetryAction(saved?'feedback':'save');}finally{setSaving(false);}
 }
 async function retryFeedback() {if(!feedbackQuestion)return;setSaving(true);setError('');try{await scoreQuestion(feedbackQuestion);}catch(e){setError(e instanceof Error?e.message:'Feedback could not be created. Please retry.');setRetryAction('feedback');}finally{setSaving(false);}}
 async function restart() {setSaving(true);setError('');try{await redo({data:{sessionId,mode}});setQuestions(previous=>previous.map(q=>({...q,answer:'',answered_at:null,star_scores:{}})));setFeedbackIndex(null);setAnswer('');queryClient.removeQueries({queryKey:['interview',sessionId,mode],exact:true});await queryClient.invalidateQueries({queryKey:['sessions']});}catch(e){setError(e instanceof Error?e.message:'The interview could not be restarted. Please retry.');setRetryAction('redo');}finally{setSaving(false);}}
 function continueInterview(){const pending=pendingFeedbackIndex(questions);setFeedbackIndex(pending>=0?pending:null);setError('');}
 function retryFailed() {if(retryAction==='save')void submit();else if(retryAction==='redo')void restart();else if(retryAction==='feedback')void retryFeedback();else setRetry(n=>n+1);}
 return <div className="interview-panel" aria-busy={loading||saving}>
 {loading?<div className="interview-loading" role="status"><LoaderCircle className="animate-spin"/><p>Preparing your {title.toLowerCase()} questions</p></div>:feedbackQuestion?<>
  <div className="interview-heading"><p className="eyebrow">{title.toUpperCase()}</p><span className="interview-count">Question {(feedbackIndex??0)+1} of 5</span></div>
  <h2 className="interview-question">{feedbackQuestion.question}</h2><p className="evidence-label">YOUR ANSWER</p><p className="interview-saved-answer">{feedbackQuestion.answer}</p>
  {feedback?<><StarFeedbackCard feedback={feedback}/><div className="interview-actions justify-end"><Button onClick={continueInterview}>{progress.complete&&pendingFeedbackIndex(questions)<0?'View summary':'Next question'}<ArrowRight/></Button></div></>:saving?<div className="interview-loading" role="status"><LoaderCircle className="animate-spin"/><p>Your answer is saved. Preparing STAR feedback…</p></div>:!error?<div className="interview-actions"><p className="text-muted-foreground text-sm">Answer saved. Feedback pending.</p><Button onClick={()=>void retryFeedback()}>Get feedback<ArrowRight/></Button></div>:null}
 </>:progress.complete?<>
  <div className="interview-heading"><div><p className="eyebrow">{title.toUpperCase()}</p><h2>Interview complete</h2><p className="text-muted-foreground">5 questions answered{average!==null&&<> · Average score <strong className="whitespace-nowrap">{average.toFixed(1)} / 10</strong></>}</p></div><Button variant="outline" disabled={saving} onClick={()=>void restart()}><RotateCcw/>Redo</Button></div>
  <div className="interview-summary">{questions.map((q,i)=>{const score=readStarFeedback(q.star_scores);return <article className="interview-summary-item" key={q.id}><p className="eyebrow">QUESTION {i+1} OF 5</p>{q.source_requirement&&<p className="interview-source">From gap: {q.source_requirement}</p>}{q.resume_evidence&&<blockquote className="interview-quote">“{q.resume_evidence}”</blockquote>}<h3>{q.question}</h3><p className="evidence-label">YOUR ANSWER</p><p className="interview-saved-answer">{q.answer}</p>{score&&<StarFeedbackCard feedback={score}/>}</article>;})}</div>
 </>:current?<>
  <div className="interview-heading"><p className="eyebrow">{title.toUpperCase()}</p><span className="interview-count">Question {progress.index+1} of 5</span></div><div className="interview-progress" aria-hidden="true">{questions.map((q,i)=><span key={q.id} className={i<=progress.index?'interview-progress-active':''}/>)}</div>{current.source_requirement&&<p className="interview-source">From gap: {current.source_requirement}</p>}{current.resume_evidence&&<blockquote className="interview-quote">“{current.resume_evidence}”</blockquote>}<h2 className="interview-question">{current.question}</h2>
  <form onSubmit={e=>{e.preventDefault();void submit();}}><VoiceAnswerControls key={current.id} questionId={current.id} disabled={saving} answer={answer} onAnswer={setAnswer} onMetadata={(type,text)=>{setInputType(type);setTranscript(text);}}/><label className="document-label" htmlFor={`answer-${mode}`}>Your answer</label><Textarea id={`answer-${mode}`} value={answer} disabled={saving} maxLength={30000} onChange={e=>setAnswer(e.target.value)} placeholder="Type or speak your answer…" className="interview-answer"/><div className="interview-actions"><span className="text-muted-foreground">{answer.length.toLocaleString()} characters</span><Button type="submit" disabled={saving||!answer.trim()}>{saving?<LoaderCircle className="animate-spin"/>:progress.index===4?<Check/>:null}{progress.index===4?'Finish':'Next question'}{progress.index<4&&!saving&&<ArrowRight/>}</Button></div></form>
 </>:null}
 {error&&<div className="interview-error"><p role="alert" className="form-error">{error}</p><Button variant="outline" disabled={loading||saving} onClick={retryFailed}><RotateCcw/>Retry</Button></div>}
 </div>;
}
