# Testing and validation

## Verified

- `npm run build` passed after the application and Edge Function source changes, transforming 1,645 modules and emitting both Vite entry pages and the demo media.
- `npm test` passed seven Node built-in tests for private/special IPv4 and IPv6 blocking, public HTTP(S) URL acceptance, local/credentialed URL rejection, required website/report fields, optional GitHub URL behavior, and evidence redaction. These tests do not exercise live DNS, Browserless, or Supabase.
- A prior local Playwright interaction check recorded in the project task history confirmed the auth screenshot carousel rotates from slide 0 to 1 after 3.6 seconds, pauses while hovered, and responds to manual indicator selection. No browser console errors were observed in that check.
- The target repository's integration push was confirmed at `c29de6d` before the current readiness updates.

## Not verified

- `npm test` covers pure input/security helpers. It is not an end-to-end test suite. The Playwright dependency is also used for showcase capture.
- Read-only REST checks against the configured Supabase host returned HTTP 401 for each of the ten table endpoints. This indicates the supplied public key was rejected; it does not prove whether tables or RLS policies exist.
- The last recorded `run-investigation` HTTP OPTIONS request returned 404. The deployed function was not found at the configured project endpoint during that check.
- The public Storage bucket listing returned HTTP 200 and did not include `replayforge-evidence`.
- No authenticated user-token test, two-user RLS isolation test, Browserless session, persisted screenshot, or live investigation was performed.
- Public Vercel routes `/`, `/workspace.html`, and `/auth/callback` responded with HTTP 200. The deployed login JavaScript did not contain the local Supabase project hostname or startup diagnostic, so this does not establish the latest source/configuration is deployed.
- The current `run-investigation` endpoint OPTIONS request returned HTTP 404.
- Final readiness commit `b9f8627` was pushed to the official `origin/main`; a read-only remote check confirmed the same SHA.

## Initial build environment issue

The first sandboxed build stopped with Windows `EPERM` while Vite resolved the existing `src/main.tsx`. Rerunning the same build with approved project file access passed; no source correction was required.
