import { describe, expect, it } from 'vitest';
import { canAnalyze, canCreateSession, validateEvidence, matchResumeQuote, sampleResume, sampleJob } from '@/lib/coach';
describe('Coach rules', () => {
 it('allows at most ten saved sessions', () => { expect(canCreateSession(9)).toBe(true); expect(canCreateSession(10)).toBe(false); });
 it('requires at least 200 characters in both documents', () => { expect(canAnalyze('a'.repeat(199),'b'.repeat(200))).toBe(false); expect(canAnalyze('a'.repeat(200),'b'.repeat(199))).toBe(false); expect(canAnalyze('a'.repeat(200),'b'.repeat(200))).toBe(true); });
 it('retains exact evidence and rejects invented resume lines', () => { const a=validateEvidence({company_or_title:'Android Developer',requirements:[{requirement:'Kotlin',status:'Covered',resume_evidence:'Built in Kotlin.'},{requirement:'Testing',status:'Covered',resume_evidence:'Wrote unit tests.'}]},'Built in Kotlin.'); expect(a.requirements[0]?.resume_evidence).toBe('Built in Kotlin.');expect(a.requirements[1]?.status).toBe('Missing');expect(a.requirements[1]?.resume_evidence).toBe('none'); });
 it('keeps a skills-only mention buried', () => {const a=validateEvidence({company_or_title:'Android Developer',requirements:[{requirement:'Hilt',status:'Buried',resume_evidence:'Skills: Hilt.'}]},'Skills: Hilt.');expect(a.requirements[0]?.status).toBe('Buried');});
 it('matches resume quotes despite leading bullets or whitespace while rejecting invented text', () => {
  const resume = '• Led checkout roadmap from discovery through launch.\n  - Built weekly KPI dashboards in Looker.';
  expect(matchResumeQuote('Led checkout roadmap from discovery through launch.', resume)).toBe('• Led checkout roadmap from discovery through launch.');
  expect(matchResumeQuote('Built weekly KPI dashboards in Looker.', resume)).toBe('- Built weekly KPI dashboards in Looker.');
  expect(matchResumeQuote('Increased revenue by 40% in Q4.', resume)).toBeNull();
 });
 it('provides a general job-seeker sample with two missing job requirements', () => {expect(canAnalyze(sampleResume,sampleJob)).toBe(true);expect(sampleJob).toContain('SQL');expect(sampleJob).toContain('A/B experiments');expect(sampleResume).not.toContain('SQL');expect(sampleResume).not.toContain('A/B experiments');});
});