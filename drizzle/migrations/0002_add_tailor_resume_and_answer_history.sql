ALTER TABLE public.sessions
  ADD COLUMN IF NOT EXISTS gap_responses jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS tailored_resume text NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS public.interview_answer_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  question_id uuid NOT NULL REFERENCES public.interview_answers(id) ON DELETE CASCADE,
  mode text NOT NULL CHECK (mode IN ('role', 'gap', 'resume')),
  question_index integer NOT NULL,
  question text NOT NULL,
  answer text NOT NULL,
  input_type text NOT NULL DEFAULT 'chat' CHECK (input_type IN ('chat', 'voice')),
  transcript text NOT NULL DEFAULT '',
  star_scores jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS interview_answer_history_session_mode_idx
  ON public.interview_answer_history (session_id, mode, created_at DESC);

CREATE INDEX IF NOT EXISTS interview_answer_history_user_id_idx
  ON public.interview_answer_history (user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.interview_answer_history TO authenticated;
GRANT ALL ON public.interview_answer_history TO service_role;

ALTER TABLE public.interview_answer_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners can select interview answer history"
  ON public.interview_answer_history
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Owners can insert interview answer history"
  ON public.interview_answer_history
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Owners can update interview answer history"
  ON public.interview_answer_history
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Owners can delete interview answer history"
  ON public.interview_answer_history
  FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);