import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import type { Database } from '@/integrations/supabase/types';

const credentialsSchema = z.object({ token: z.string().min(1).max(8000), questionId: z.string().uuid() });
export async function authorizeVoiceQuestion(input: unknown) {
  const { token, questionId } = credentialsSchema.parse(input);
  const url = process.env['SUPABASE_URL'];
  const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  if (!url || !key) throw new Error('Voice is unavailable. Please type your answer.');
  const client = createClient<Database>(url, key, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const claims = await client.auth.getClaims(token);
  if (claims.error || !claims.data?.claims.sub) throw new Error('Please log in again.');
  const result = await client.from('interview_answers').select('question,answered_at').eq('id', questionId).eq('user_id', claims.data.claims.sub).single();
  if (result.error || result.data.answered_at) throw new Error('This question is unavailable.');
  return { question: result.data.question };
}