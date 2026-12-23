# ReplayForge

ReplayForge is a React + TypeScript + Vite product preview for taking a bug report through reproduction, diagnosis, a proposed repair, and verification. The investigation journey, screenshots, replay and test output are clearly labeled sample demonstration content. The public authentication page includes a three-screenshot product showcase and narrated workflow video. The six sample-interface Playwright screenshots remain in the repository as demonstration assets; they do not show real AI execution or live browser automation.

## Run locally

Requires Node.js 20 or later.

```bash
npm install
npm run dev
```

Open the Vite URL. The initial page is authentication. Guest access opens the workspace without an account. The “Try the Interactive Demo” action opens the nine-step voice-guided walkthrough. Theme switching follows the operating system on first visit and saves later choices in local storage. Run a production compile with `npm run build` and serve it with `npm run preview`.

## Demo

The public login page places one responsive, animated screenshot showcase to the left of the existing authentication form. It rotates through the three real project screenshots every 3.5 seconds, pauses on hover, and provides manual indicators. The workflow video sits directly below the showcase. The screenshots are captured ReplayForge workspace states, including the saved investigation `901B637F`. The player synchronizes a locally generated English narration WAV with the original workflow footage and includes English caption cues. The source WebM remains unchanged.

<p>
  <a href="demo-assets/01-dashboard-overview.png"><img src="demo-assets/01-dashboard-overview.png" width="32%" alt="Workspace Overview" /></a>
  <a href="demo-assets/02-saved-investigation-901B637F.png"><img src="demo-assets/02-saved-investigation-901B637F.png" width="32%" alt="Saved Investigation" /></a>
  <a href="demo-assets/03-investigation-submission.png"><img src="demo-assets/03-investigation-submission.png" width="32%" alt="Investigation Submission" /></a>
</p>

**Product workflow demonstration:** [Original 62-second WebM footage](demo-assets/ReplayForge-workflow-demo.webm), [synchronized English narration track](demo-assets/replayforge-workflow-narration.wav), and [English captions](demo-assets/replayforge-workflow-captions.vtt). Play the narrated version on the public login page, where video controls keep the voice track synchronized. The footage sequences captured UI screens and does not represent operational Browserless execution or AI diagnosis.

## Supabase authentication setup

The email/password, Google, and GitHub buttons call Supabase Auth when configured. Provider credentials are configured in Supabase, not in this repository. Without Supabase project settings, sign-in shows a setup message and guest access remains available.

1. Create a Supabase project.
2. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. Supabase's public `anon` key is accepted as the legacy fallback `VITE_SUPABASE_ANON_KEY`. These are browser-visible public values; never put provider client secrets in Vite environment variables.
3. In Supabase **Authentication → URL Configuration**, set the Site URL to `http://localhost:5173` (or your deployed origin) and add `http://localhost:5173/auth/callback` to the Redirect URLs allow list. Add the production callback URL too, for example `https://replayforge.example/auth/callback`. The production host must rewrite `/auth/callback` to the Vite app's `index.html`.
4. For each provider below, register the callback URL shown in its Supabase provider settings. For a hosted project it is usually `https://<project-ref>.supabase.co/auth/v1/callback`. This provider callback is different from the app callback `/auth/callback` in step 3.
5. Add each provider's client ID and secret to the matching Supabase provider settings, enable it, save, then restart Vite after editing `.env.local`.

### Provider setup

- **Google:** Create a Web application OAuth client in Google Cloud. Add the app origin (`http://localhost:5173` and production origin) as an authorized JavaScript origin, and the Supabase callback URL as an authorized redirect URI. Put the client ID and secret in Supabase's Google provider. See [Supabase Google sign-in setup](https://supabase.com/docs/guides/auth/social-sign-in/auth-google).
- **GitHub:** Create a GitHub OAuth App. Set its Authorization callback URL to the Supabase callback URL, then put its client ID and client secret in Supabase's GitHub provider. See [Supabase GitHub sign-in setup](https://supabase.com/docs/guides/auth/social-sign-in/auth-github).

The browser starts Google or GitHub authorization with Supabase, which redirects back to the provider callback; Supabase then redirects to `/auth/callback`. The app exchanges the PKCE code, persists the session through Supabase's client storage, displays the user's available name/email, and provides sign-out. OAuth users may not have a display name; email is used as the fallback. Supabase provider secrets stay in Supabase settings.

## Sample showcase screenshots

The six local PNGs are actual Playwright screenshots of the sample application in `showcase-capture.html` and `src/showcase/ShowcaseCapture.tsx`. Each capture uses a 1600 × 1000 desktop viewport. Reproduction triggers the Remove control to show one remaining item with the stale `$68.00` subtotal (expected `$32.00`). The source application and each screenshot are explicitly marked as sample/demo content.

To recapture them, run Vite in one terminal, then run `npm run capture:showcase` in another. Playwright uses `PLAYWRIGHT_CHROME_PATH` if set; otherwise the script expects Chrome at `C:\Program Files\Google\Chrome\Application\chrome.exe`. Set `SHOWCASE_CAPTURE_URL` if Vite is on another origin. The six committed capture assets are:

- `public/media/showcase/bug-reproduction.png`
- `public/media/showcase/root-cause-diagnosis.png`
- `public/media/showcase/browser-replay.png`
- `public/media/showcase/test-generation.png`
- `public/media/showcase/ai-code-repair.png`
- `public/media/showcase/verification.png`

## Demonstration boundaries

The sample replay steps, diagnosis, code comparison, test states and verification screen are representative UI content. The proposed code change was not applied to a repository; screenshots are not evidence of actual AI execution, a real browser replay, or a real test suite run. Guest access is local demo access and does not create an authenticated account. Browser speech synthesis, when available, reads the walkthrough's visible narration text. The product workflow video in the Demo section is a sequence of captured UI screens, not a live browser run; its English voice track is a separate local WAV synchronized by the login-page player. The original WebM remains intact.

## Database foundation

Authenticated workspace storage, migrations, RLS and Supabase setup instructions are documented in [`supabase/README.md`](supabase/README.md). The migration creates the database schema and private evidence bucket; no sample investigation rows are seeded.

## Competition evidence

The current implementation, verification boundaries, product assets and remaining deployment requirements are documented in the [ReplayForge competition evidence pack](docs/evidence-pack/README.md). Live Supabase and Edge Function status must be verified independently before describing browser investigations as operational.
