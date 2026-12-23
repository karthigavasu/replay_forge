# ReplayForge project conventions

- Build the frontend with React, TypeScript, and Vite. Use Supabase Auth only through `src/lib/supabase.ts`; browser code may contain the Supabase URL and public publishable/anon key, never provider client secrets.
- Keep reusable UI components in `src/components`, demonstration content in `src/data`, and the screenshot-source sample UI in `src/showcase`.
- Mark demonstration results clearly; never imply browser automation, AI analysis, source edits, test execution, or GitHub actions are connected.
- Use semantic controls, keyboard-friendly interactions, accessible names, visible focus states, responsive layouts, and the theme variables in `src/styles.css`.
- Keep public landing, authentication, local guest demo, walkthrough, and workspace views distinct. The initial route is auth. Workspace entry stays available via guest access; when a Supabase session exists, show available user name/email and allow sign-out.
- Keep split auth, social providers, carousel and signup modes in `src/components/AuthExperience.tsx`; provider UI lives in `SocialSignIn.tsx`; provider identifiers and Supabase client setup live in `src/lib/supabase.ts`. Redirect provider OAuth through Supabase, with `/auth/callback` exchanging the PKCE code. Do not present OAuth as configured until project keys and provider credentials are supplied.
- The six carousel descriptions and local PNG paths live in `src/data/authShowcase.ts`. The screenshot assets under `public/media/showcase/` are real Playwright captures of a local sample interface, not evidence of live AI analysis or real browser automation. Capture source is `showcase-capture.html`, `src/showcase`, and `scripts/capture-showcase.mjs`.
- Keep the nine-stage walkthrough in `src/components/InteractiveWalkthrough.tsx` and narration/step copy in `src/data/walkthrough.ts`. Browser speech synthesis is optional; keep narration visible when unavailable. Auto-advance stays opt-in.
- Use the shared `Page` type and sidebar navigation for workspace destinations. New sections should provide a meaningful, responsive demonstration view.
- Demo interactions may change local React state, but label replay, diagnosis, test and code output as simulated. Do not suggest that sample outputs came from live browser execution, repository changes, or a real test suite.
- Keep auth theme tokens and lamp metadata in `src/data/lampThemes.ts`; the CSS visuals are not Three.js. Sound stays opt-in and animations respect reduced-motion settings.
- Use native buttons, links, labels and expandable `details` where possible. Run `npm run build` after code changes.
