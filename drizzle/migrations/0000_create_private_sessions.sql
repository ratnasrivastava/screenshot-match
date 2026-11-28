CREATE TABLE public.sessions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL DEFAULT auth.uid(), title text NOT NULL, company text, resume_text text NOT NULL CHECK (char_length(resume_text) >= 200), job_text text NOT NULL CHECK (char_length(job_text) >= 200), gap_analysis jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sessions TO authenticated;
GRANT ALL ON public.sessions TO service_role;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY sessions_select ON public.sessions FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY sessions_insert ON public.sessions FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY sessions_update ON public.sessions FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY sessions_delete ON public.sessions FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE INDEX sessions_owner_created_idx ON public.sessions(user_id, created_at DESC);
CREATE FUNCTION public.enforce_session_limit() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$ BEGIN
IF TG_OP = 'UPDATE' AND NEW.user_id <> OLD.user_id THEN RAISE EXCEPTION 'Session owner cannot change'; END IF;
IF TG_OP = 'INSERT' THEN
PERFORM pg_advisory_xact_lock(hashtextextended(NEW.user_id::text, 0));
IF (SELECT count(*) FROM public.sessions WHERE user_id = NEW.user_id) >= 10 THEN RAISE EXCEPTION 'You have 10 sessions. Delete one to add another.'; END IF;
END IF;
RETURN NEW; END; $$;
CREATE TRIGGER sessions_limit BEFORE INSERT OR UPDATE ON public.sessions FOR EACH ROW EXECUTE FUNCTION public.enforce_session_limit();