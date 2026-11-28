import { z } from 'zod';
import type { Analysis } from './coach';
export const interviewModeSchema = z.enum(['role', 'gap', 'resume']);
export type InterviewMode = z.infer<typeof interviewModeSchema>;
export const QUESTION_COUNT = 5;
export const generatedQuestionsSchema = z.object({ questions: z.array(z.object({ question: z.string().min(20), technology: z.string().min(1), kind: z.enum(['technical','design','project']), source_requirement: z.string(), resume_evidence: z.string() })).length(QUESTION_COUNT) });
export type GeneratedQuestion = z.infer<typeof generatedQuestionsSchema>['questions'][number];
export function gapQuestionSources(analysis: Analysis, resume: string) {
 const lines = new Set(resume.split(/\r?\n/));
 const gaps = analysis.requirements.filter(r => r.status === 'Buried' || r.status === 'Missing');
 const covered = analysis.requirements.filter(r => r.status === 'Covered' && lines.has(r.resume_evidence));
 const ordered = [...gaps, ...covered];
 if (!ordered.length) throw new Error('No verified requirements are available for this interview.');
 return Array.from({length:QUESTION_COUNT},(_,i)=>ordered[i % ordered.length]);
}
export function validateInterviewQuestions(questions: GeneratedQuestion[], mode: InterviewMode, analysis: Analysis, resume: string, job: string) {
 if (questions.length !== QUESTION_COUNT) throw new Error('The interview needs exactly five questions. Please retry.');
 const sources = mode === 'gap' ? gapQuestionSources(analysis,resume) : [];
 const lines = new Set(resume.split(/\r?\n/));
 if (mode === 'role' && questions.filter(q=>q.kind==='design').length !== 1) throw new Error('The role interview was incomplete. Please retry.');
 return questions.map((q,i) => {
  const allowed = mode==='role' ? job : `${job}\n${resume}`;
  if (!allowed.toLowerCase().includes(q.technology.toLowerCase()) || !q.question.toLowerCase().includes(q.technology.toLowerCase()) || /tell me about yourself/i.test(q.question)) throw new Error('A question was not specific to your documents. Please retry.');
  const source = sources[i];
  if (mode==='gap' && (!source || q.source_requirement !== source.requirement)) throw new Error('The gap questions did not match your report. Please retry.');
  if (mode==='resume' && (!lines.has(q.resume_evidence) || !q.resume_evidence.trim() || /^skills\s*:/i.test(q.resume_evidence))) throw new Error('A resume quote could not be verified. Please retry.');
  return { question:q.question, source_requirement:mode==='gap' ? q.source_requirement : '', resume_evidence:mode==='resume' ? q.resume_evidence : '' };
 });
}
export function interviewProgress(rows: { answered_at: string | null }[]) {
 const next = rows.findIndex(r=>r.answered_at===null);
 return { index: next < 0 ? QUESTION_COUNT : next, complete: rows.length===QUESTION_COUNT && next===-1 };
}
export const answerSchema = z.string().trim().min(1,'Enter an answer before continuing.').max(30000,'Keep your answer under 30,000 characters.');
