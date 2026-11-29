# Resume-To-Interview Coach
## Dark Tech redesign
- [x] Replace the Raw Form theme with the new uploaded dark design across public and private pages.
- [x] Verify desktop/mobile navigation, account screens and saved-session presentation without changing existing functionality; ten focused tests pass and signed-in pages have no overflow or page errors.

- [x] Public landing page and light design system.
- [x] Email and Google login, logout, no extra profiles. Google is enabled; external Google consent was not exercised.
- [x] Private sessions, deletion, and enforced ten-session limit.
- [x] Resume/job input, sample, AI analysis, saved gap report and title editing.
- [x] Rule tests and end-to-end verification with a temporary account, including desktop/mobile reports and database-enforced limits.

## Typed interviews
- [x] Generate and save five job-specific questions per interview mode on first opening.
- [x] Private answer storage, incremental saving, restoration and redo.
- [x] Three interview tabs below the report, progress, answer box, summaries and retries.
- [x] Fourteen rule/routing tests and signed-in end-to-end verification of all modes, reload restoration, summaries, redo and mobile layout; other pages unchanged. Isolated verification session removed.

## STAR feedback
- [x] Generate and save validated STAR feedback for each answer, with exact vague-claim quotes and scores out of ten.
- [x] Show feedback before continuing, restore saved feedback, and show tab/session averages.
- [x] Seventeen focused tests passed; signed-in verification covered feedback in all three modes, completion, saved feedback/progress, averages, Redo, mobile layout, and recovery after a simulated feedback failure. Verification session removed.

## Voice interviews
- [x] Secure built-in live question reading and editable voice transcript integration.
- [x] Type/Speak controls, permission explanation, silence pause/resume and typing fallback.
- [x] Save voice input metadata and retain STAR feedback; 27 tests pass. Signed-in simulated live events verified edited answer/raw transcript storage, real STAR feedback, restoration, mobile layout and permission-denied chat fallback; isolated sessions removed.
- [ ] Real audible live voice end-to-end verification: sandbox WebRTC remained in ICE checking and the service closed at the initial heartbeat deadline. Hosted microphone/playback and published verification remain blocked by the test environment and absence of a published app.

## General job seekers, resume tailoring & interview improvements
- [x] Remove "Coming later" labels and generalize copy, metadata, samples, and AI prompts for all job seekers.
- [x] Speed up "Go to my sessions" navigation and session list loading.
- [x] Add interactive follow-up questions on Missing and Buried gap items and save responses.
- [x] Add "Tailor resume" option at the bottom of the gap report using Missing/Buried answers.
- [x] Add "Want to practice before interview?" section with highlighted interview mode buttons.
- [x] Save interview answers and feedback in history; reopen completed interviews with an editable answer box.
- [x] Move voice control to an in-box mic icon (candidate speaks only, no AI reading questions) and expand text feedback to what's right, what's wrong, and how to respond better.
- [x] Fix Resume interview quote verification error.

## Document uploads and interview refinements
- [x] PDF/DOCX resume and job uploads with private original-file storage.
- [x] Structure-preserving DOCX tailoring; explicit PDF-to-DOCX conversion and PDF export workflow. Original bytes and non-text DOCX parts verified unchanged; longer text can change pagination and PDF conversion can change layout.
- [x] Company–role session naming and collapsible gap/resume sections.
- [x] Repair microphone lifecycle; simulated transcription/permission fallback verified. Lower-effort concise feedback and nonblocking list refresh retain the selected model; observed feedback takes 9–12 seconds.
- [x] Role and Gap interviews match Resume interview: editable answers, feedback, saved history, and another editable answer box after submitting; repeated submissions and reload verified.
- [x] Focused rule tests, signed-in uploads/downloads, private storage, PDF conversion/print readiness, and mobile verification. Real microphone recognition/live transport remain unverified in the sandbox (see Voice interviews).

## Account, voice, resume viewing and Raw Form redesign
- [x] Remove the signup form's eight-character restriction and add forgot/reset password flows.
- [x] Keep first-tap dictation alive through browser recognition pauses; retain silence stopping and typing fallback. Unit and signed-in simulated browser checks preserve words across restart; real microphone hardware remains covered by the open voice verification task above.
- [x] Verify Role interview uses the same answer, feedback, history and retry experience as Gap and Resume; parameterized tests cover all three modes and Role was exercised in the signed-in app.
- [x] Add private uploaded-resume viewing from saved sessions; signed-in DOCX rendering and original download checked.
- [x] Apply the uploaded Raw Form editorial/brutalist design reference across the app and verify mobile/desktop flows; no horizontal overflow or browser page errors observed.

## Email and Google access
- [x] Keep email signup/login, Google and forgot password; enable immediate access for new email signups without email confirmation or an added two-factor step.
- [x] Real email signup reached sessions immediately; logout and password login succeeded without a second factor. Forgot-password page opened; 12 focused tests passed including Google handoff/session verification. Google remains enabled; external Google consent and reset email delivery were not exercised.
