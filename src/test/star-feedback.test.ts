import { describe, expect, it } from 'vitest';
import { STAR_PARTS, starFeedbackSchema, validateStarFeedback, averageStarScore, pendingFeedbackIndex, type StarFeedback } from '@/lib/star-feedback';
const feedback: StarFeedback = {
 Situation:{status:'Clear',why:'The answer identifies the offline caching problem.'},
 Task:{status:'Weak',why:'The goal lacks an explicit constraint.'},
 Action:{status:'Clear',why:'The answer describes the personal implementation.'},
 Result:{status:'Missing',why:'No measured outcome is provided.'},
 whats_right:'You clearly explained the caching implementation you owned.',
 whats_wrong:'You did not quantify the outcome or state the initial constraints.',
 how_to_improve:'Start by stating the performance constraint, then close with the measurable impact.',
 vague_claims:[{phrase:'much faster',detail_question:'How much faster, compared with what baseline?'}],score:6,
};
describe('STAR feedback rules',()=>{
 it('requires all four STAR rows with Clear, Weak or Missing and a reason',()=>{
  expect(STAR_PARTS).toEqual(['Situation','Task','Action','Result']);
  for(const part of STAR_PARTS){expect(starFeedbackSchema.safeParse({...feedback,[part]:undefined}).success).toBe(false);expect(starFeedbackSchema.safeParse({...feedback,[part]:{status:'Good',why:'Reason.'}}).success).toBe(false);expect(starFeedbackSchema.safeParse({...feedback,[part]:{status:'Clear',why:''}}).success).toBe(false);}
  expect(starFeedbackSchema.parse(feedback).Result.status).toBe('Missing');
 });
 it('accepts scores only between zero and ten, including zero',()=>{expect(starFeedbackSchema.safeParse({...feedback,score:0}).success).toBe(true);expect(starFeedbackSchema.safeParse({...feedback,score:10}).success).toBe(true);for(const score of [-1,11])expect(starFeedbackSchema.safeParse({...feedback,score}).success).toBe(false);});
 it('quotes the exact unchanged phrase from the answer',()=>{expect(validateStarFeedback(feedback,'I made the app much faster.').vague_claims[0]?.phrase).toBe('much faster');expect(()=>validateStarFeedback(feedback,'I made the app faster.')).toThrow();expect(()=>validateStarFeedback({...feedback,vague_claims:[{phrase:'Much faster',detail_question:'How much faster?'}]},'much faster')).toThrow();});
 it('asks for missing detail without suggesting any number',()=>{for(const detail_question of ['Was it 50% faster?','Did you reach ten thousand users?','Improved speed.'])expect(()=>validateStarFeedback({...feedback,vague_claims:[{phrase:'much faster',detail_question}]},'much faster')).toThrow();expect(validateStarFeedback(feedback,'much faster').vague_claims[0]?.detail_question).toBe('How much faster, compared with what baseline?');});
 it('allows an empty vague claims list when no claims are vague',()=>{expect(validateStarFeedback({...feedback,vague_claims:[]},'I implemented Room caching.').vague_claims).toEqual([]);});
 it('averages all scored answered questions, not averages of tab averages',()=>{const scores=[2,8,8,8,8,8];const rows=scores.map(score=>({answered_at:'saved',star_scores:{...feedback,score}}));expect(averageStarScore(rows)).toBe(7);expect(averageStarScore(rows.slice(1))).toBe(8);});
 it('excludes unanswered, legacy unscored and invalid feedback without treating zero as missing',()=>{expect(averageStarScore([{answered_at:null,star_scores:feedback},{answered_at:'saved',star_scores:{}},{answered_at:'saved',star_scores:{...feedback,score:11}},{answered_at:'saved',star_scores:{...feedback,score:0}}])).toBe(0);expect(averageStarScore([{answered_at:'saved',star_scores:{}}])).toBeNull();});
 it('restores saved answers awaiting feedback before advancing and clears scores on redo',()=>{const rows=[{answered_at:'saved',star_scores:feedback},{answered_at:'saved',star_scores:{}},{answered_at:null,star_scores:{}}];expect(pendingFeedbackIndex(rows)).toBe(1);const reset=rows.map(()=>({answered_at:null,star_scores:{}}));expect(pendingFeedbackIndex(reset)).toBe(-1);expect(averageStarScore(reset)).toBeNull();});
});