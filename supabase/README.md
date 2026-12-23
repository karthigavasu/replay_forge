# ReplayForge database foundation

## Apply migrations

The version-controlled migrations must be applied in this order:

1. `migrations/20261222120000_initial_schema.sql` creates the ten normalized public tables, constraints, indexes, and foreign keys.
2. `migrations/20261222120100_rls_storage.sql` installs timestamp and workspace-owner triggers, investigation audit logging, RLS policies, table grants, and the private evidence bucket and policies.
3. `migrations/20261222120200_workspace_creator_rpc.sql` adds the authenticated-user workspace provisioning RPC used by the client.
4. `migrations/20261222120300_investigation_repository_url.sql` adds the optional, constrained GitHub repository URL column.
5. `migrations/20261222120400_ensure_investigation_repository_url.sql` is an idempotent compatibility migration for databases where that column was absent.

Before applying migrations to an existing project, run `tests/phase3_preflight.sql` in Supabase SQL Editor and review every result. It is read-only. Existing table, function, trigger, or policy name collisions must be resolved deliberately; the migrations do not replace existing functions or policies. A pre-existing `replayforge_private` schema is treated as a collision: inspect it and resolve that deliberately before applying the first migration.

With Supabase CLI linked to the intended project, run `npx supabase@latest db push` from the repository root. Alternatively, paste and run each of the five migrations in order in Supabase SQL Editor. Do not run them against a project before confirming it is the intended ReplayForge project. The app creates a user's first workspace on their first authenticated workspace visit after these migrations are applied; existing accounts are not backfilled until then.

## Supabase dashboard setup

- In **Project Settings → API**, keep the existing project URL and publishable/anon key in local environment configuration. The frontend only reads those public values through `src/lib/supabase.ts`.
- Never put a service-role key in Vite variables or browser code. Future background workers and privileged writes must run in a trusted server or Edge Function environment.
- In **Authentication → URL Configuration**, allow the production app origin. Keep the `/auth/callback` redirect URL allowed for email confirmation, OAuth, and recovery. Local authentication callback settings from Phase 2 remain necessary.
- The OAuth providers configured in Supabase remain Google and GitHub. Provider client credentials belong in Supabase provider settings.
- Migration 2 creates a private `replayforge-evidence` Storage bucket, limited to 50 MiB objects and the listed image/video/archive/JSON/text MIME types. If a bucket with this ID or name already exists, the migration accepts it only when its name, privacy, size limit, and MIME list match exactly. Otherwise, it raises an error and the transaction rolls back without changing the existing bucket. Inspect its objects and settings manually; then deliberately choose a different bucket ID or make a reviewed manual change before retrying. Do not delete or rename a bucket until its existing objects and consumers are accounted for.
- Supabase's Data API must expose the `public` schema (the default for standard Supabase projects). RLS is enabled on all ten tables.
- Keep the `replayforge_private` helper schema out of the Data API's exposed schema list. Authenticated roles receive only the SQL usage and function execution needed by RLS; the helper routines are not product RPC endpoints.

## Data model and access

The tenant root is `workspaces`; `workspace_memberships` assigns `owner`, `admin`, `member`, or `viewer`. Investigations and their runs, replays, artifacts, diagnoses, suggestions, and tests carry the workspace and investigation identifiers. Composite foreign keys prevent child records from pointing across workspaces. Audit events are workspace-scoped and triggers record investigation create/update/delete events and workspace archival without copying report text into the audit log.

Workspace deletion is a soft archive. An owner or admin can set `workspaces.deleted_at`; this records an `archived` audit event, hides the workspace and its data from normal authenticated access, and blocks Storage access. It does not cascade-delete investigations, artifacts, or audit history. Authenticated clients have no physical workspace DELETE grant, and the audit-event foreign key uses `ON DELETE RESTRICT` so privileged physical deletion also fails while audit events remain. Retention or legal deletion must be handled as an explicit, reviewed administrative process.

Owners and admins manage workspace membership. Members can create and update investigations and artifact metadata. Viewers can read workspace data. Run and replay records, diagnoses, suggestions, and test results are read-only to browser clients; future service workers must create actual results so clients cannot manufacture success states. Audit events are read-only to owners/admins and are written by the database trigger.

Large artifacts are stored in the private bucket, never in row payloads. Use object paths of the form:

```text
<workspace UUID>/<investigation UUID>/<artifact UUID>/<file name>
```

Create the `evidence_artifacts` metadata row before uploading the Storage object. Storage read/upload/delete policies check that the exact object path is represented by a workspace artifact row and that the authenticated user has the corresponding workspace role. The frontend does not yet upload artifacts; that belongs to a later implementation phase.

Deleting an investigation cascades its artifact metadata, but PostgreSQL cannot cascade-delete corresponding objects in Supabase Storage. The RLS check then denies access to those orphaned objects. A later trusted cleanup worker should remove such objects; do not give browser clients broad Storage delete access to solve this.

## Verification

After applying the migrations, run `tests/phase3_verification.sql` as one complete script in SQL Editor. It lists the ten tables, foreign keys, table privileges, policies, triggers, bucket settings, and empty initial counts; its final `DO` block raises if required security checks fail. A zero investigation count is expected until an authenticated user saves a report.

## Isolated browser investigation

`functions/run-investigation/index.ts` is a Supabase Edge Function. It validates the caller's Supabase session and editor membership, creates real queued/running/completed/failed records, connects to remote Chromium through Playwright, collects the final page URL/title/HTTP status, browser console errors and failed requests, uploads an actual PNG screenshot to the private bucket, and stores result metadata in the run summary. Browser clients cannot write result tables. GitHub repository URLs are saved as report context only; no repository is cloned or executed. The function accepts only HTTP(S), rejects local and private address literals, resolves hostnames before navigation and each request, limits a run to 50 seconds, 120 requests and a 12 MiB screenshot, and limits each user to one active and ten recent runs. Browserless's built-in SSRF blocklist must remain enabled to protect against DNS rebinding and private-network redirects; never disable it on a self-hosted Browserless service.

### Deploy the browser function

1. Create a [Browserless account](https://www.browserless.io/) and copy its API token. The supported endpoint is the Browserless Chromium **CDP WebSocket** form, for example `wss://production-sfo.browserless.io?token=<BROWSERLESS_API_TOKEN>`. The code uses `chromium.connectOverCDP`, which matches Browserless's default CDP endpoint; do not use its `/chromium/playwright` native-protocol endpoint with this code.
2. In the Supabase Dashboard for this project, open **Edge Functions → Secrets** and set:
   - `APP_ORIGIN` to the exact deployed ReplayForge origin, such as `https://app.example.com` (origin only, no path or trailing slash).
   - `BROWSERLESS_WS_ENDPOINT` to the secure Browserless WebSocket URL above. Keep the token in this secret; do not add it to Vite variables, source code, or chat.
3. From the repository root, authenticate with `npx supabase@latest login`, then deploy with `npx supabase@latest functions deploy run-investigation --project-ref <SUPABASE_PROJECT_REF>`. The project ref is the subdomain in the Supabase project URL. The checked-in `supabase/config.toml` keeps JWT verification enabled. The function uses Supabase's injected `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` only on the server. Do not pass `--no-verify-jwt`.

No database migration is needed for deployment. Without the Browserless secret or deployed function, the UI reports that the real run could not start; it never presents a successful replay.

### Recommended two-user isolation test

1. Create two temporary Auth users, A and B, and sign each into a separate private browser session. Let each session initialize its own workspace and save one uniquely named report.
2. Record both workspace and investigation UUIDs from an administrative SQL query. While signed in as A, query investigations and memberships filtered by B's workspace UUID through the authenticated Supabase client/API; expect zero rows. Attempt to insert an investigation using B's workspace UUID; expect an RLS error. Repeat with B targeting A.
3. Create an evidence metadata row and object as A, then try to read, upload to, and delete that exact object as B. Each action must be denied. Verify A can still read its own data and object.
4. Do not use a service-role key for these checks. Remove the temporary users and test data only after checking the archive/audit retention behavior.
