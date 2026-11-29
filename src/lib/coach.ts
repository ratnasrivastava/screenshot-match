import { z } from 'zod';
export const SESSION_LIMIT = 10;
export const canCreateSession = (count: number) => count < SESSION_LIMIT;
export const canAnalyze = (resume: string, job: string) => resume.length >= 200 && job.length >= 200;
export const analysisSchema = z.object({ company_or_title: z.string().min(1), requirements: z.array(z.object({ requirement: z.string().min(1), status: z.enum(['Covered', 'Buried', 'Missing']), resume_evidence: z.string() })).min(1) });
export type Analysis = z.infer<typeof analysisSchema>;
export const gapResponseSchema = z.object({ answer: z.enum(['yes', 'no']), detail: z.string().max(4000) });
export const gapResponsesSchema = z.record(z.string(), gapResponseSchema);
export type GapResponse = z.infer<typeof gapResponseSchema>;
export type GapResponses = z.infer<typeof gapResponsesSchema>;
const stripBullet = (s: string) => s.trim().replace(/^(?:[-*•·▪◦–—]+\s*)+/, '').trim();
const normalizeText = (s: string) => stripBullet(s).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim();
export function matchResumeQuote(quote: string, resume: string): string | null {
  const trimmed = quote.trim();
  if (!trimmed || trimmed === 'none') return null;
  const rawLines = resume.split(/\r?\n/);
  if (rawLines.includes(quote)) return quote;
  if (rawLines.includes(trimmed)) return trimmed;
  const normQuote = normalizeText(trimmed);
  if (normQuote.length < 4) return null;
  const lowerQuote = normQuote.toLowerCase();
  for (const line of rawLines) {
    const normLine = normalizeText(line);
    if (!normLine) continue;
    if (normLine === normQuote || normLine.toLowerCase() === lowerQuote) return line.trim();
  }
  for (const line of rawLines) {
    const normLine = normalizeText(line);
    if (normLine.length >= normQuote.length && normLine.toLowerCase().includes(lowerQuote)) return line.trim();
  }
  const normResume = normalizeText(resume).toLowerCase();
  if (normResume.includes(lowerQuote)) return trimmed;
  return null;
}
export function validateEvidence(analysis: Analysis, resume: string): Analysis {
  return { ...analysis, requirements: analysis.requirements.map(r => {
    if (r.status === 'Missing' || r.resume_evidence === 'none') return { ...r, status: 'Missing', resume_evidence: 'none' };
    const matched = matchResumeQuote(r.resume_evidence, resume);
    return matched ? { ...r, resume_evidence: matched } : { ...r, status: 'Missing', resume_evidence: 'none' };
  }) };
}
export const sampleResume = `Alex Morgan — Product Manager
Product manager with four years of experience shipping consumer web and mobile products.
Led the checkout and order-tracking roadmap from discovery through launch with design and engineering.
Ran customer interviews and usability tests to prioritize quarterly feature releases.
Built weekly KPI dashboards in Looker to track conversion and retention across active cohorts.
Partnered with marketing and support teams to launch onboarding improvements.
Skills: Roadmapping, User Research, Looker, Jira, Figma, Stakeholder Management.
Managed sprint planning, backlog grooming, and release communications across two product squads.`;
export const sampleJob = `Northstar — Product Manager
We are looking for a mid-level product manager for our digital commerce team.
Requirements:
Own the end-to-end product roadmap for checkout and post-purchase experiences.
Conduct customer interviews and usability research to validate product hypotheses.
Track funnel conversion and retention metrics using analytics dashboards.
Manage agile sprints and release priorities in Jira.
Write SQL queries to analyze product usage and cohort behavior directly.
Design and evaluate A/B experiments to measure feature impact.
Collaborate with engineering, design, and marketing teams on launch execution.`;
