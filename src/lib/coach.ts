import { z } from 'zod';
export const SESSION_LIMIT = 10;
export const canCreateSession = (count: number) => count < SESSION_LIMIT;
export const canAnalyze = (resume: string, job: string) => resume.length >= 200 && job.length >= 200;
export const analysisSchema = z.object({ company_or_title: z.string().min(1), requirements: z.array(z.object({ requirement: z.string().min(1), status: z.enum(['Covered', 'Buried', 'Missing']), resume_evidence: z.string() })).min(1) });
export type Analysis = z.infer<typeof analysisSchema>;
export function validateEvidence(analysis: Analysis, resume: string): Analysis {
  const lines = new Set(resume.split(/\r?\n/));
  return { ...analysis, requirements: analysis.requirements.map(r => r.status === 'Missing' || r.resume_evidence === 'none' || !lines.has(r.resume_evidence) ? { ...r, status: 'Missing', resume_evidence: 'none' } : r) };
}
export const sampleResume = `Alex Morgan — Android Developer
Android developer with four years of experience building consumer applications.
Built shopping and order-tracking screens in Kotlin with Jetpack Compose.
Used Coroutines and Flow to load network data and expose reactive UI state.
Implemented offline product caching with Room and integrated REST APIs with Retrofit.
Worked with designers and product managers to ship accessible Android screens.
Skills: Kotlin, Jetpack Compose, Coroutines, Flow, Room, Hilt, Git.
Maintained an existing MVVM codebase and reviewed pull requests with the Android team.`;
export const sampleJob = `Northstar — Android Developer
We are looking for a mid-level Android developer for our mobile commerce team.
Requirements:
Build production Android features using Kotlin and Jetpack Compose.
Use Coroutines and Flow for asynchronous operations and reactive state.
Implement offline persistence with Room.
Use Hilt for dependency injection across feature modules.
Write unit tests with JUnit and UI tests with Compose testing APIs.
Design modular architecture and maintain CI/CD pipelines with GitHub Actions.
Collaborate with product and design teams and participate in code reviews.`;
