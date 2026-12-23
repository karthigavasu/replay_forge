# ReplayForge

**Live Demo:** [Open ReplayForge — Live Application](https://replayforge-gamma.vercel.app/)

**Source:** [karthigavasu/replay_forge](https://github.com/karthigavasu/replay_forge)

ReplayForge is a debugging workspace for turning an unclear bug report into an organized investigation. It addresses the context lost between a report, reproduction evidence, diagnosis, proposed repair, and verification.

> **Operational status:** The UI, Supabase integration, migrations, and a secured browser-investigation Edge Function are in the source. A working build does not prove the live Supabase schema, Edge Function, or Browserless service is configured. The saved diagnosis, repair, and test interfaces remain demonstration content; there is no connected AI diagnosis, repository patching, or regression-test execution.

## Main workflow

1. Sign in with email/password or a configured Google/GitHub provider, or enter the guest demonstration.
2. In an authenticated workspace, submit a required website URL and bug description. A GitHub repository URL is optional context.
3. ReplayForge saves the investigation to the user's workspace when Supabase is configured and the migrations are applied.
4. When the Edge Function and Browserless CDP endpoint are deployed, the function visits the site with Playwright, captures a screenshot, console errors and failed requests, and stores run/evidence records.
5. Review persisted investigations and browser evidence in the workspace. Diagnosis, suggested fixes, and test results are illustrative UI unless a real future service is connected.

The public login page has a three-image animated screenshot showcase and a product-workflow video with synchronized narration and captions. The media demonstrates the interface; it is not evidence of a live browser run.

## Technologies and architecture

- React 18, TypeScript, Vite 6, and Lucide icons for the web application.
- Supabase Auth and PostgreSQL with Row Level Security for accounts and workspace data.
- Supabase Edge Functions with Playwright Core over Chromium CDP for the browser-investigation service.
- Supabase Storage for private screenshot artifacts. Large media is not stored in database rows.
- Vercel for the Vite multi-page static application (`index.html` and `workspace.html`). `vercel.json` rewrites `/auth/callback` to the auth entry.

Browser configuration is centralized in `src/lib/supabase.ts`. The browser receives only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (or the legacy public `VITE_SUPABASE_ANON_KEY`). The service-role key and Browserless token are server-side secrets only.

## Run locally

Requires Node.js 20 or later.

```bash
npm install
Copy-Item .env.example .env.local
npm run dev
```

Set these values in `.env.local` using the Supabase dashboard; do not commit the file:

```text
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
```

The Supabase URL and public key are browser-visible by design and must be protected by RLS. Never put provider client secrets, `SUPABASE_SERVICE_ROLE_KEY`, or Browserless tokens in Vite variables. Without frontend project configuration, the guest demo remains available and authentication reports that setup is missing.

## Supabase database setup

Read [`supabase/README.md`](supabase/README.md) before applying SQL. It contains the read-only preflight, exact migration order, verification script, access model, retention behavior, and two-user isolation procedure.

Apply the five migrations in timestamp order:

1. `supabase/migrations/20261222120000_initial_schema.sql`
2. `supabase/migrations/20261222120100_rls_storage.sql`
3. `supabase/migrations/20261222120200_workspace_creator_rpc.sql`
4. `supabase/migrations/20261222120300_investigation_repository_url.sql`
5. `supabase/migrations/20261222120400_ensure_investigation_repository_url.sql`

For an existing project, run `supabase/tests/phase3_preflight.sql` first and resolve reported collisions deliberately. After migration, execute the entire `supabase/tests/phase3_verification.sql` script in the Supabase SQL Editor. These SQL files have not been independently executed against the live project in this workspace.

## Browser investigation service

The implementation is `supabase/functions/run-investigation/index.ts`; JWT verification is enabled in `supabase/config.toml`. It requires a valid signed-in user, checks workspace membership, validates HTTP(S) URLs, rechecks routed requests, and limits run duration, request count, screenshot size, and per-user rate. It does not clone or execute the submitted GitHub repository.

To deploy, authenticate the Supabase CLI and use the intended project reference:

```bash
npx supabase@latest login
npx supabase@latest functions deploy run-investigation --project-ref jdslxzmjdlckqfadmjxp
```

In Supabase **Edge Functions → Secrets**, configure:

- `APP_ORIGIN`: the exact deployed Vercel origin.
- `BROWSERLESS_WS_ENDPOINT`: a secure Browserless Chromium CDP WebSocket URL. Keep its token in this server-side secret.
- `SUPABASE_SERVICE_ROLE_KEY`: required by the current function implementation if it is not already provided in the Edge Function runtime. Never expose it to the browser.

The function calls `chromium.connectOverCDP`; configure Browserless's CDP WebSocket endpoint, not its native Playwright protocol endpoint. Keep Browserless SSRF protections enabled. A configured source file is not proof of a deployed or successful service; verify persisted run status and screenshot evidence before claiming a real investigation succeeded.

## Security design

- RLS scopes workspace records to memberships and roles; result tables are not writable by browser clients.
- Workspace archival is soft deletion, and audit history is retained under the migration's foreign-key policy.
- Evidence uses a private Supabase Storage bucket and workspace-scoped object paths.
- Vite variables are public. Only the public Supabase URL/key belong in frontend configuration.
- Website URLs are untrusted input. Private/local targets are rejected in the Edge Function; Browserless network protections are also required to mitigate DNS rebinding and redirect risks.
- User repository URLs are saved as context only. Repository code is not executed.

## Checks and development

```bash
npm run build
npm test
```

The build runs TypeScript project checks (`tsc -b`) and Vite production compilation. `npm test` runs Node built-in tests for investigation input validation, private/special IPv4 and IPv6 filtering, and evidence redaction; these do not replace live Supabase or Browserless tests. There is no configured lint script. `npm run capture:showcase` is an asset-capture utility, not a product test suite; it uses `PLAYWRIGHT_CHROME_PATH` when set and otherwise expects Chrome at the documented Windows path in the script.

## Vercel deployment

Import the official GitHub repository in Vercel with framework **Vite**, build command `npm run build`, and output directory `dist`. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for the Production environment, then deploy. In Supabase **Authentication → URL Configuration**, set the Site URL to the production origin and allow `<production-origin>/auth/callback`. Configure Google and GitHub provider credentials in Supabase, not in Vercel frontend variables.

The public URL listed above is the configured demo address. A current browser-authenticated production workflow and Edge Function result are not asserted by this repository documentation.

## Demo assets

- [Workspace Overview](demo-assets/01-dashboard-overview.png)
- [Saved Investigation](demo-assets/02-saved-investigation-901B637F.png)
- [Investigation Submission](demo-assets/03-investigation-submission.png)
- [Original workflow video](demo-assets/ReplayForge-workflow-demo.webm)
- [Synchronized narration](demo-assets/replayforge-workflow-narration.wav)
- [English captions](demo-assets/replayforge-workflow-captions.vtt)

The video is a capture of the UI workflow and does not claim Browserless execution or AI diagnosis. Six separate Playwright screenshots in `public/media/showcase/` show a clearly labeled sample interface; capture source is `showcase-capture.html`, `src/showcase`, and `scripts/capture-showcase.mjs`.

## Competition evidence

See the [Evidence Pack](docs/evidence-pack/README.md) for provenance, implementation boundaries, tests, artifacts, and remaining external verification. The final [submission readiness report](docs/HACKATHON-SUBMISSION-READINESS.md) records the current assessment and checklist.
