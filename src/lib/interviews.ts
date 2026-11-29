import { z } from 'zod';
import { matchResumeQuote, type Analysis } from './coach';
export const interviewModeSchema = z.enum(['role', 'gap', 'resume']);
export type InterviewMode = z.infer<typeof interviewModeSchema>;
export const QUESTION_COUNT = 5;
export const generatedQuestionsSchema = z.object({ questions: z.array(z.object({ question: z.string().min(20), technology: z.string().min(1), kind: z.enum(['technical','design','project']), source_requirement: z.string(), resume_evidence: z.string() })).length(QUESTION_COUNT) });
export type GeneratedQuestion = z.infer<typeof generatedQuestionsSchema>['questions'][number];
export function buildInterviewPromptInput(mode: InterviewMode, title: string, jobText: string, resumeText: string) {
 if (mode === 'role') return `SESSION TITLE: ${title}\nJOB DESCRIPTION:\n${jobText}`;
 return `SESSION TITLE: ${title}\nJOB POST:\n${jobText}\nRESUME:\n${resumeText}`;
}
export function gapQuestionSources(analysis: Analysis, resume: string) {
 const gaps = analysis.requirements.filter(r => r.status === 'Buried' || r.status === 'Missing');
 const covered = analysis.requirements.filter(r => r.status === 'Covered' && matchResumeQuote(r.resume_evidence, resume) !== null);
 const ordered = [...gaps, ...covered];
 if (!ordered.length) throw new Error('No verified requirements are available for this interview.');
 return Array.from({length:QUESTION_COUNT},(_,i)=>ordered[i % ordered.length]);
}
const normLower = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase();
export function validateInterviewQuestions(questions: GeneratedQuestion[], mode: InterviewMode, analysis: Analysis, resume: string, job: string) {
 if (questions.length !== QUESTION_COUNT) throw new Error('The interview needs exactly five questions. Please retry.');
 const sources = mode === 'gap' ? gapQuestionSources(analysis,resume) : [];
 if (mode === 'role' && questions.filter(q=>q.kind==='design').length !== 1) throw new Error('The role interview was incomplete. Please retry.');
 const allowedText = normLower(mode==='role' ? job : `${job}\n${resume}`);
 return questions.map((q,i) => {
  const term = normLower(q.technology);
  const qText = normLower(q.question);
  if (!term || !allowedText.includes(term) || !qText.includes(term) || /tell me about yourself/i.test(q.question)) throw new Error(mode==='role' ? 'A question was not specific to the job description. Please retry.' : 'A question was not specific to your documents. Please retry.');
  const source = sources[i];
  if (mode==='gap' && (!source || q.source_requirement !== source.requirement)) throw new Error('The gap questions did not match your report. Please retry.');
  let verifiedEvidence = '';
  if (mode==='resume') {
   const matched = matchResumeQuote(q.resume_evidence, resume);
   if (!matched || /^skills\s*:/i.test(matched.trim())) throw new Error('A resume quote could not be verified. Please retry.');
   verifiedEvidence = matched;
  }
  return { question:q.question, source_requirement:mode==='gap' ? q.source_requirement : '', resume_evidence:verifiedEvidence };
 });
}
export function interviewProgress(rows: { answered_at: string | null }[]) {
 const next = rows.findIndex(r=>r.answered_at===null);
 return { index: next < 0 ? QUESTION_COUNT : next, complete: rows.length===QUESTION_COUNT && next===-1 };
}
export const answerSchema = z.string().trim().min(1,'Enter an answer before continuing.').max(30000,'Keep your answer under 30,000 characters.');
