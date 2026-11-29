import { z } from 'zod';

export const STAR_PARTS = ['Situation', 'Task', 'Action', 'Result'] as const;
const rowSchema = z.object({ status: z.enum(['Clear', 'Weak', 'Missing']), why: z.string().trim().min(1) });
export const starFeedbackSchema = z.object({
  Situation: rowSchema, Task: rowSchema, Action: rowSchema, Result: rowSchema,
  whats_right: z.string().trim().min(1).optional(),
  whats_wrong: z.string().trim().min(1).optional(),
  how_to_improve: z.string().trim().min(1).optional(),
  vague_claims: z.array(z.object({ phrase: z.string().min(1), detail_question: z.string().trim().min(1) })),
  score: z.number().min(0).max(10),
});
export type StarFeedback = z.infer<typeof starFeedbackSchema>;
const normSpaces = (s: string) => s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
export function validateStarFeedback(value: unknown, answer: string): StarFeedback {
  const feedback = starFeedbackSchema.parse(value);
  const normAnswer = normSpaces(answer);
  for (const claim of feedback.vague_claims) {
    const hasExact = answer.includes(claim.phrase);
    const hasNorm = normAnswer.includes(normSpaces(claim.phrase));
    if (!claim.phrase.trim() || (!hasExact && !hasNorm)) throw new Error('A feedback quote could not be verified. Please retry.');
    if (!claim.detail_question.endsWith('?') || /\d|\b(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|hundred|thousand|million)\b/i.test(claim.detail_question)) {
      throw new Error('Feedback must ask for details without suggesting numbers. Please retry.');
    }
  }
  return feedback;
}
export function readStarFeedback(value: unknown): StarFeedback | null {
  const parsed = starFeedbackSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}
export function averageStarScore(rows: { answered_at: string | null; star_scores: unknown }[]): number | null {
  const scores = rows.flatMap(row => {
    const feedback = row.answered_at ? readStarFeedback(row.star_scores) : null;
    return feedback ? [feedback.score] : [];
  });
  return scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : null;
}
export function pendingFeedbackIndex(rows: { answered_at: string | null; star_scores: unknown }[]): number {
  return rows.findIndex(row => row.answered_at !== null && !readStarFeedback(row.star_scores));
}

const rowJson = { type: 'object', additionalProperties: false, required: ['status', 'why'], properties: { status: { type: 'string', enum: ['Clear', 'Weak', 'Missing'] }, why: { type: 'string' } } };
export const starFeedbackJsonSchema = {
  type: 'object', additionalProperties: false,
  required: ['Situation', 'Task', 'Action', 'Result', 'whats_right', 'whats_wrong', 'how_to_improve', 'vague_claims', 'score'],
  properties: {
    Situation: rowJson, Task: rowJson, Action: rowJson, Result: rowJson,
    whats_right: { type: 'string' },
    whats_wrong: { type: 'string' },
    how_to_improve: { type: 'string' },
    vague_claims: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['phrase', 'detail_question'], properties: { phrase: { type: 'string' }, detail_question: { type: 'string' } } } },
    score: { type: 'number', minimum: 0, maximum: 10 },
  },
};