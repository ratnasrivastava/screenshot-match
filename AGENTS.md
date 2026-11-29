<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Application structure
- Classify signup password rejections in a browser-safe helper so actionable guidance does not weaken auth protections or obscure unrelated failures.
- Keep the app-wide visual theme in shared CSS tokens and component variants; apply page-specific composition without changing persisted interview or document logic for design-only requests.
- Keep authenticated content in named routes under the private layout; public landing and auth stay outside so shareable URLs remain public.
- Use the trailing-underscore route convention for full-page session details so they do not nest inside the session list without an Outlet.
- Private session reads and mutations use authenticated server functions and owner RLS; the database trigger serializes inserts to enforce the session cap under concurrency.
- Keep analysis parsing, evidence validation, input thresholds and sample documents in browser-safe domain helpers for focused rule tests.
- AI calls run only inside authenticated server handlers; validate exact resume lines and job-derived titles before saving successful reports.
- Persist five ordered interview rows per session and mode before collecting answers; session-locked generation claims prevent concurrent duplicate AI calls, and redo clears answers atomically without regenerating questions.
- Deduplicate interview opening requests through Query and keep server-function hook identity out of effect dependencies to prevent repeated generation on rerenders.
- Save answers before a separate authenticated STAR evaluation, validate feedback against the persisted answer, and condition feedback writes on its saved timestamp so Redo cannot receive stale scores; restore unscored answers before advancing and derive averages from valid scored answers only.
- Live interview voice uses a persistent same-origin relay with verified user tokens and owner-scoped saved questions; keep Gateway credentials server-only, preserve heartbeat/final-drain cleanup, and submit editable answers separately from raw transcripts so voice cannot bypass the interview or STAR flow.
- Gap follow-up responses and tailored resumes persist on sessions, and scored interview attempts archive into interview_answer_history so reopening completed interviews starts with a fresh editable answer box without losing past feedback.
- Candidate voice input lives inside the answer box using browser speech recognition with a silent live-relay fallback; depend on stable stop actions, not hook result objects, so render updates cannot cancel dictation.
- Store original PDF/DOCX files in owner-scoped private Storage and session metadata; original files are immutable so tailoring cannot overwrite source documents.
- DOCX tailoring edits verified text nodes in the existing ZIP/XML package, retaining run/paragraph/section properties and all other parts; PDF text-to-DOCX conversion requires explicit consent because layout fidelity is not guaranteed.
- All three interview modes share answer, feedback, fresh retry input and history presentation so behavior remains consistent.
