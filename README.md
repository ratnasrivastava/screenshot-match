# Resume-To-Interview Coach

Paste your resume and a job post. See your gaps, tailor your resume, and practise interview answers for that exact role.

Job seekers apply with a resume that may not match the job, then walk into interviews without preparing for the gaps. This app turns one resume and one job post into a gap report, a tailored resume, and focused interview practice with feedback.

## Features

- **Sign-up and login**: email and password, Google sign-in, and forgot/reset password.
- **Private sessions**: each user can keep up to 10 sessions. Each session stores the job post, resume, gap report, tailored resume and interview answers, and only its owner can read them.
- **Resume and job input**: paste text or upload a PDF or DOCX file up to 10 MB. Original files are stored in private storage and never overwritten.
- **Gap report**: each job requirement is marked Covered (clearly in an experience or project line), Buried (mentioned only in passing, such as a skills list), or Missing. Covered and Buried rows show the exact resume line used as evidence.
- **Gap follow-up**: answer questions about Missing and Buried items. Your answers are saved to the session.
- **Resume tailoring**: the AI suggests minimal text edits to existing paragraphs using only facts from your resume and notes. DOCX edits keep the original layout. A PDF can be tailored only after you agree to convert it to DOCX, because layout may change.
- **Interview practice**: three modes (Role, Gap and Resume), with five job-specific questions each.
- **Answers and voice**: type or speak your answers. Voice uses browser speech recognition, with a live voice relay as fallback.
- **STAR feedback**: each answer is scored from 0 to 10 on specificity, relevance and STAR completeness. Feedback covers what went right, what went wrong, how to improve it, and quotes vague claims from your answer with a follow-up question. Feedback is saved, and you can redo an interview.
- **History**: completed interview attempts are archived, so past feedback is kept when you start again.

## Tech stack

- TanStack Start (React 19) with file-based routing in `src/routes/`
- Vite, Tailwind CSS v4, and Radix UI components in `src/components/ui/`
- Supabase for authentication, Postgres with owner-scoped row-level security, and file storage
- Drizzle schema in `drizzle/` (migrations are managed in Lovable)
- AI through the Lovable AI gateway, called only from server functions in `src/lib/`
- Vitest and Testing Library for tests

## Getting started

You need Node.js and npm. Install them with [nvm](https://github.com/nvm-sh/nvm#installing-and-updating) if needed.

```sh
git clone https://github.com/ratnasrivastava/screenshot-match
cd screenshot-match
npm i
npm run dev
```

### Environment variables

The client reads these from `.env`:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_SUPABASE_PROJECT_ID`

Server-side AI calls need `LOVABLE_API_KEY`. Set it in Lovable Secrets. Do not put it in browser code or in the repository.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Build for production |
| `npm run preview` | Preview the production build |
| `npm run test` | Run the test suite once |
| `npm run test:watch` | Run tests in watch mode |
| `npm run lint` | Run ESLint |
| `npm run format` | Format the code with Prettier |

## Project structure

- `src/routes/`: pages. `index.tsx` is the landing page, `auth.tsx` handles sign-in, `_authenticated/` holds private pages (sessions, new session, session details).
- `src/lib/`: domain logic and server functions. Includes gap analysis, interview generation, STAR feedback, document upload and DOCX tailoring, and the live voice relay.
- `src/components/`: shared UI, including the interview tabs, gap report, resume viewer and voice controls.
- `src/test/`: tests for routing, auth, documents, interviews, STAR feedback and voice answers.
- `supabase/`: Supabase project configuration.
- `drizzle/`: database schema and migrations.

## Known limits

- Real audible voice in a live interview has not been verified end to end. The sandbox could not complete the WebRTC connection, and microphone playback has not been tested in a published app.
- Google sign-in has been enabled, but the external Google consent step has not been tested.
- Tailored DOCX files can change page count, and PDF-to-DOCX conversion can change layout.

## Built with Lovable

This project was built with [Lovable](https://lovable.dev). Changes made in the Lovable editor are committed to this repository. Database schema changes and secrets are managed in Lovable, so ask there rather than editing those files by hand.
