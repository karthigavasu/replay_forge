# ReplayForge hackathon submission readiness

## Project overview

ReplayForge is a debugging workspace intended to keep a bug report, browser evidence, diagnosis, proposed repair and verification in one place. Its product idea addresses context loss during bug handoff. The value proposition is plausible, but market demand and originality relative to competing products have not been independently researched in this evidence pack.

## Live application and source

- Live URL supplied for the project: [Open ReplayForge — Live Application](https://replayforge-gamma.vercel.app/)
- Official source/deployment repository: [karthigavasu/replay_forge](https://github.com/karthigavasu/replay_forge)
- Verified source-history integration before these readiness edits: `c29de6d` (merge preserving target `e848d85` and ReplayForge `0b5e734`).
- Final readiness update: `b9f8627`, pushed to official `main` and confirmed at the remote branch.

The live URL and repository routes are identified. `/`, `/workspace.html`, and `/auth/callback` returned HTTP 200, but the current production login bundle did not contain the local Supabase host or the latest safe configuration diagnostic after commit `b9f8627` was pushed. The latest source is not verified as deployed. No production browser session or signup was tested.

## Implemented in source

- React, TypeScript and Vite public/auth and workspace pages with the ReplayForge dark neon visual system.
- Supabase Auth integration through a shared client, with email/password, Google, GitHub, recovery, callback handling and persisted sessions when configured.
- Authenticated workspace and investigation persistence functions; investigation URL/report validation and optional repository URL handling.
- Five version-controlled PostgreSQL migration files defining ten tables, RLS, workspace provisioning, audit retention, evidence storage, and repository URL compatibility.
- Edge Function source for authenticated workspace-authorized Playwright CDP runs, evidence upload, run state persistence, bounded resources, URL/DNS checks, and result display.
- A three-image login showcase, captured UI workflow video, narration and captions. Assets demonstrate the interface rather than a live browser run.
- Shared URL/evidence security helpers and seven automated Node tests.

## Not implemented or not verified

- No real AI diagnosis provider, automatic repair, repository clone/patch, or generated regression test execution is connected.
- Supabase migrations, live RLS isolation, configured Google/GitHub providers, and the current private storage bucket have not been independently verified against the live project in this review.
- The current unauthenticated OPTIONS check of the Edge Function endpoint returned 404. No Browserless session or genuine end-to-end investigation was executed.
- No authenticated production signup/login or protected workspace test was run; this requires valid account access and configured providers.
- No eight-stage official lifecycle rubric names were found in repository evidence. Confirm exact organizer wording before mapping those stages.
- Historical prompt transcripts and reasoning-effort settings are not captured in the repository. The current runtime identifies the model family as GPT-6, but this is not a complete historical Codex usage record.

## Architecture summary

The frontend is a Vite multi-page application: `index.html` serves authentication and `workspace.html` serves the workspace. Browser auth uses the public Supabase URL and publishable/anon key only. PostgreSQL RLS scopes records through workspace memberships. The Edge Function checks the user session and membership, uses a server-side service key for controlled writes, connects Playwright to Browserless Chromium CDP, then stores screenshot bytes in private Supabase Storage and metadata/results in PostgreSQL. User-provided GitHub URLs are saved as context and repository code is never executed.

The pure security helpers reject local and special-purpose address targets and remove query strings/fragments from stored evidence URLs. They cannot pin DNS resolution inside Browserless; keep Browserless network-level SSRF protections enabled.

## Actual verification

- `npm test`: seven local tests passed for investigation input rules, IPv4/IPv6 filtering, public HTTP(S) URL handling, and evidence sanitization.
- `npm run build`: passed after the current application and Edge Function source changes (1,645 Vite modules transformed).
- `package.json` includes no lint script. The test script does not exercise Supabase, DNS resolution, Edge Function deployment or Browserless.
- Prior read-only Supabase REST checks returned HTTP 401 using the supplied local public key, so schema and RLS status could not be established. A prior function endpoint check returned 404.
- No live user data was created or changed. No production database write was attempted.

## Security review summary

- `.env` is ignored and untracked; browser configuration is limited to public Vite variables.
- Service-role and Browserless credentials are expected only in Supabase Edge Function secret storage.
- Browser writes to result tables are denied by the checked-in migration design; live enforcement still needs verification SQL and two-user isolation testing.
- Website targets are checked for local/private and special IP ranges, DNS answers are checked, request and run limits are present, and Browserless network protections are required against DNS-rebinding/redirect risks.
- Console/error text is redacted and persisted evidence URLs omit query strings and fragments.
- User repositories are not executed.

## Deployment verification

The repository was safely integrated into the official deployment repository without rewriting history. Public routes respond, but the current bundle appears older than the local Supabase diagnostic; production auth is not verified. Supabase project and Edge Function deployment are not verified. A local build cannot establish production configuration.

## Evidence Pack index

- [Evidence overview](evidence-pack/README.md)
- [Lifecycle coverage](evidence-pack/lifecycle-coverage.md)
- [Codex usage and provenance](evidence-pack/codex-usage.md)
- [Engineering decisions](evidence-pack/engineering-decisions.md)
- [Testing and validation](evidence-pack/testing-and-validation.md)
- [Project evolution](evidence-pack/project-evolution.md)
- [Artifacts index](evidence-pack/artifacts-index.md)
- [Submission checklist](evidence-pack/submission-checklist.md)

## Evidence-based judging feedback

| Judging category | Evidence-based assessment |
| --- | --- |
| Lifecycle Coverage and Depth — 30 | Partial. The repository includes persistence and browser-run source; live database/browser execution and the diagnosis-to-fix-to-test lifecycle are not demonstrated end to end. Official lifecycle stage names remain unconfirmed. |
| Codex Capability Use and Fit — 25 | Not fully evidenced. The current mission and implementation changes are visible in this session/repository, but there is no complete prompt transcript or historical usage export. |
| Model and Reasoning-Effort Discipline — 20 | Not evidenced sufficiently. Current model family is visible, but historical model and reasoning-effort settings are unavailable. |
| Working Result and Engineering Craft — 15 | Partial. The app has a maintained build, migrations, RLS design, CDP function source and security tests; live deployment/auth/database/browser evidence remains incomplete. |
| Problem Worth Solving and Originality — 10 | Plausible developer-workflow problem and coherent product direction. No user research, adoption data, or originality comparison was performed, so no stronger claim is supported. |

No numerical score is assigned because the missing live evidence and rubric-stage wording would make one speculative.

## Remaining external requirements

1. In Vercel, deploy the latest `main` from `karthigavasu/replay_forge`. The local Vercel CLI is unavailable/unauthenticated here. Confirm `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` are available to the Production build and inspect the safe startup diagnostic.
2. In Supabase, confirm the production Site URL and `/auth/callback` allow-list; verify Google/GitHub credentials in provider settings without sharing them.
3. Run the read-only preflight as appropriate and the consolidated `supabase/tests/phase3_verification.sql` against the intended live project; separately perform the documented two-user isolation test.
4. Configure `APP_ORIGIN` and `BROWSERLESS_WS_ENDPOINT` in Supabase Edge Function Secrets, confirm `SUPABASE_SERVICE_ROLE_KEY` is available to the function runtime, deploy with the Supabase CLI, and verify a real `https://example.com` run including persisted screenshot and status.
5. Confirm exact official eight-stage lifecycle names and provide actual Codex session/model/reasoning records if the competition requires them.

## Final submission checklist

- [x] Public repository and project source documented.
- [x] Product screenshots, video, narration and captions indexed.
- [x] Seven automated security and investigation-input tests pass.
- [x] `npm run build` passed after current source changes.
- [ ] Current Vercel deployment and auth callback verified.
- [ ] Supabase migrations, RLS isolation, and configured OAuth providers verified live.
- [ ] Browserless-backed browser investigation verified with persisted evidence.
- [ ] Official lifecycle stage labels and historical Codex usage evidence confirmed.
- [ ] Competition submission reviewed and submitted by the project owner.

**Readiness conclusion:** ReplayForge is a substantial, honest product implementation and a good demonstration of the intended debugging workflow. It is not yet evidenced as a fully operational public investigation product or fully submission-ready until the external Supabase, Browserless and production checks above pass.
