# Engineering decisions

## Application

- React, TypeScript and Vite build the frontend. Vite has two HTML entry points: the public/auth entry (`index.html`) and workspace entry (`workspace.html`). `vercel.json` provides the auth callback rewrite.
- Supabase browser setup is centralized in `src/lib/supabase.ts`. Frontend configuration is limited to the project URL and public publishable/anon key. No service-role key belongs in browser code.
- Authentication and workspace views retain the existing ReplayForge visual theme. The login experience contains one three-image animated showcase and the workflow video; the dashboard itself has no product showcase.

## Data and access control

- The first migration defines ten normalized tables: workspaces, workspace memberships, investigations, investigation runs, browser replays, evidence artifacts, AI diagnoses, fix suggestions, test runs and audit events.
- The second migration adds private helper functions, triggers, grants, RLS policies and the private evidence bucket. Later migrations provide workspace owner provisioning and nullable repository URL compatibility.
- Workspace-scoped foreign keys and membership-based RLS are used to isolate tenants. Browser roles cannot write run/replay/diagnosis/suggestion/test results. Workspace archive is soft deletion to retain audit records.
- Large evidence objects use private Supabase Storage paths; table rows contain metadata only.
- URL validation rejects private/special IPv4 and IPv6 addresses and DNS answers. Browserless network-level SSRF controls remain necessary because remote DNS resolution is outside this function's network namespace.
- Evidence URLs have query strings and fragments removed before persistence, and credential-shaped tokens are redacted from collected console/error text.

## Browser investigation

`run-investigation` requires a valid user JWT, checks membership, validates the target URL and applies run/request/screenshot/time limits. It uses Playwright's Chromium CDP connection method, which requires a compatible Browserless CDP WebSocket endpoint. It records actual browser data only when deployed and configured. GitHub URLs are context only; repository code is not cloned or executed. AI diagnosis is not implemented as a real provider integration.

## Open operational decisions

- The checked-in `supabase/config.toml` uses the local project identifier `replayforge`; deployment must specify the actual Supabase project reference explicitly.
- The local public key returned 401 for REST table access in this verification. Confirm the correct public key in the Supabase dashboard/Vercel environment before treating database or RLS checks as complete.
- Browserless endpoint and Vercel deployment credentials are not available in this environment, so the Edge Function was not deployed and end-to-end browser testing was not run.
