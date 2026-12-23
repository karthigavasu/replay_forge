# Artifacts index

## Product media

- `demo-assets/01-dashboard-overview.png` — Workspace Overview.
- `demo-assets/02-saved-investigation-901B637F.png` — Saved Investigation.
- `demo-assets/03-investigation-submission.png` — Investigation Submission.
- `demo-assets/ReplayForge-workflow-demo.webm` — original captured UI workflow footage.
- `demo-assets/replayforge-workflow-narration.wav` — English narration track used by the login-page player.
- `demo-assets/replayforge-workflow-captions.vtt` — English captions.
- `public/media/showcase/*.png` — six Playwright captures of the explicitly marked sample interface; not live investigation evidence.

## Relevant implementation

- Authentication: `src/components/AuthExperience.tsx`, `src/lib/supabase.ts`.
- Workspace and investigation UI: `src/App.tsx`, `src/lib/workspace-data.ts`.
- Schema, RLS and storage: `supabase/migrations/`, `supabase/tests/`.
- Browser function source: `supabase/functions/run-investigation/index.ts`.
- Shared URL/evidence security helpers and unit tests: `supabase/functions/_shared/security.mjs`, `supabase/tests/security.test.mjs`.
- Vite configuration: `vite.config.ts`; SPA callback rewrite: `vercel.json`.
- Local deployment and setup guidance: `README.md`, `supabase/README.md`.

## Hosting status

- Official GitHub deployment repository: [karthigavasu/replay_forge](https://github.com/karthigavasu/replay_forge).
- Vercel production URL supplied for the project: [replayforge-gamma.vercel.app](https://replayforge-gamma.vercel.app/). Current deployment and authentication were not verified in this review.
- Supabase Edge Function URL: endpoint check returned 404; do not treat it as deployed.
