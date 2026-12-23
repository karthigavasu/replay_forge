# Testing and validation

## Verified

- `npm run build` completed successfully in the project workspace. It ran `tsc -b` and `vite build`, transforming 1,644 modules and emitting both `dist/index.html` and `dist/workspace.html` plus the screenshots, WebM, WAV and caption assets.
- A prior local Playwright interaction check recorded in the project task history confirmed the auth screenshot carousel rotates from slide 0 to 1 after 3.6 seconds, pauses while hovered, and responds to manual indicator selection. No browser console errors were observed in that check.
- Git working tree was clean before preparing this evidence pack. `main` tracked `origin/main` at `c5bc469`.

## Not verified

- `package.json` does not define a unit or integration test script. The Playwright dependency is present for screenshot capture, not a configured automated test suite.
- Read-only REST checks against the configured Supabase host returned HTTP 401 for each of the ten table endpoints. This indicates the supplied public key was rejected; it does not prove whether tables or RLS policies exist.
- The `run-investigation` HTTP OPTIONS request returned 404. The deployed function was not found at the configured project endpoint.
- The public Storage bucket listing returned HTTP 200 and did not include `replayforge-evidence`.
- No authenticated user-token test, two-user RLS isolation test, Browserless session, persisted screenshot, or live investigation was performed.
- Vercel production deployment and public URL were not verified.

## Initial build environment issue

The first sandboxed build stopped with Windows `EPERM` while Vite resolved the existing `src/main.tsx`. Rerunning the same build with approved project file access passed; no source correction was required.
