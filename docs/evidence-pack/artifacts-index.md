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
- Vite configuration: `vite.config.ts`; SPA callback rewrite: `vercel.json`.
- Local deployment and setup guidance: `README.md`, `supabase/README.md`.

## Hosting status

- GitHub repository: [karthigavasu/ReplayForge](https://github.com/karthigavasu/ReplayForge).
- Vercel production URL: not verified; no authenticated Vercel deployment was available in this environment.
- Supabase Edge Function URL: endpoint check returned 404; do not treat it as deployed.
