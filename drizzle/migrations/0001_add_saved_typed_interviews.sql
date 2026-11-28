ALTER TABLE public.sessions ADD COLUMN interview_generation jsonb NOT NULL DEFAULT '{}'::jsonb;
CREATE TABLE public.interview_answers (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), session_id uuid NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE, user_id uuid NOT NULL DEFAULT auth.uid(), mode text NOT NULL CHECK (mode IN ('role','gap','resume')), question text NOT NULL, answer text NOT NULL DEFAULT '', input_type text NOT NULL DEFAULT 'chat' CHECK (input_type IN ('chat','voice')), transcript text NOT NULL DEFAULT '', star_scores jsonb NOT NULL DEFAULT '{}'::jsonb, created_at timestamptz NOT NULL DEFAULT now(), question_index integer NOT NULL CHECK (question_index BETWEEN 0 AND 4), source_requirement text NOT NULL DEFAULT '', resume_evidence text NOT NULL DEFAULT '', answered_at timestamptz,
 UNIQUE(session_id,mode,question_index)
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.interview_answers TO authenticated;
GRANT ALL ON public.interview_answers TO service_role;
ALTER TABLE public.interview_answers ENABLE ROW LEVEL SECURITY;
CREATE POLICY interview_answers_select ON public.interview_answers FOR SELECT TO authenticated USING (user_id = (select auth.uid()) AND EXISTS (SELECT 1 FROM public.sessions s WHERE s.id = session_id AND s.user_id = (select auth.uid())));
CREATE POLICY interview_answers_insert ON public.interview_answers FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()) AND EXISTS (SELECT 1 FROM public.sessions s WHERE s.id = session_id AND s.user_id = (select auth.uid())));
CREATE POLICY interview_answers_update ON public.interview_answers FOR UPDATE TO authenticated USING (user_id = (select auth.uid()) AND EXISTS (SELECT 1 FROM public.sessions s WHERE s.id = session_id AND s.user_id = (select auth.uid()))) WITH CHECK (user_id = (select auth.uid()) AND EXISTS (SELECT 1 FROM public.sessions s WHERE s.id = session_id AND s.user_id = (select auth.uid())));
CREATE POLICY interview_answers_delete ON public.interview_answers FOR DELETE TO authenticated USING (user_id = (select auth.uid()) AND EXISTS (SELECT 1 FROM public.sessions s WHERE s.id = session_id AND s.user_id = (select auth.uid())));
CREATE INDEX interview_answers_owner_idx ON public.interview_answers(user_id,created_at DESC);
CREATE FUNCTION public.claim_interview(p_session uuid,p_mode text) RETURNS jsonb LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE s public.sessions; state jsonb; token uuid; BEGIN
IF p_mode NOT IN ('role','gap','resume') THEN RAISE EXCEPTION 'Invalid mode'; END IF;
SELECT * INTO s FROM public.sessions WHERE id=p_session AND user_id=(select auth.uid()) FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Session not found'; END IF;
IF (SELECT count(*) FROM public.interview_answers WHERE session_id=p_session AND mode=p_mode)=5 THEN RETURN jsonb_build_object('state','ready'); END IF;
state := s.interview_generation->p_mode;
IF state->>'state'='generating' THEN RETURN jsonb_build_object('state','busy'); END IF;
token := gen_random_uuid();
UPDATE public.sessions SET interview_generation=jsonb_set(interview_generation,ARRAY[p_mode],jsonb_build_object('state','generating','token',token)) WHERE id=p_session;
RETURN jsonb_build_object('state','claimed','token',token); END; $$;
CREATE FUNCTION public.finish_interview_generation(p_session uuid,p_mode text,p_token uuid,p_questions jsonb) RETURNS void LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE s public.sessions; item jsonb; n integer:=0; BEGIN
SELECT * INTO s FROM public.sessions WHERE id=p_session AND user_id=(select auth.uid()) FOR UPDATE;
IF NOT FOUND OR s.interview_generation->p_mode->>'token' IS DISTINCT FROM p_token::text THEN RAISE EXCEPTION 'Generation is no longer active'; END IF;
IF jsonb_array_length(p_questions)<>5 THEN RAISE EXCEPTION 'Exactly five questions required'; END IF;
FOR item IN SELECT value FROM jsonb_array_elements(p_questions) LOOP
INSERT INTO public.interview_answers(session_id,user_id,mode,question,question_index,source_requirement,resume_evidence) VALUES(p_session,(select auth.uid()),p_mode,item->>'question',n,COALESCE(item->>'source_requirement',''),COALESCE(item->>'resume_evidence',''));
n:=n+1; END LOOP;
UPDATE public.sessions SET interview_generation=jsonb_set(interview_generation,ARRAY[p_mode],jsonb_build_object('state','ready')) WHERE id=p_session;
END; $$;
CREATE FUNCTION public.fail_interview_generation(p_session uuid,p_mode text,p_token uuid) RETURNS void LANGUAGE sql SET search_path = '' AS $$ UPDATE public.sessions SET interview_generation=jsonb_set(interview_generation,ARRAY[p_mode],jsonb_build_object('state','failed')) WHERE id=p_session AND user_id=(select auth.uid()) AND interview_generation->p_mode->>'token'=p_token::text; $$;
CREATE FUNCTION public.redo_interview(p_session uuid,p_mode text) RETURNS void LANGUAGE plpgsql SET search_path = '' AS $$ BEGIN
PERFORM id FROM public.sessions WHERE id=p_session AND user_id=(select auth.uid()) FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Session not found'; END IF;
UPDATE public.interview_answers SET answer='',transcript='',input_type='chat',star_scores='{}'::jsonb,answered_at=NULL WHERE session_id=p_session AND mode=p_mode AND user_id=(select auth.uid());
END; $$;
REVOKE EXECUTE ON FUNCTION public.claim_interview(uuid,text),public.finish_interview_generation(uuid,text,uuid,jsonb),public.fail_interview_generation(uuid,text,uuid),public.redo_interview(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.claim_interview(uuid,text),public.finish_interview_generation(uuid,text,uuid,jsonb),public.fail_interview_generation(uuid,text,uuid),public.redo_interview(uuid,text) TO authenticated,service_role;