# Project evolution and Git provenance

## Git evidence

- Official deployment repository: `https://github.com/karthigavasu/replay_forge`.
- The target repository's original root `e848d85` (`Initial commit`) was preserved.
- ReplayForge history was preserved as the second parent chain: `c5bc469` (initial project import), `0a3b126` (competition evidence pack), and `0b5e734` (Supabase configuration diagnostic and fallback fix).
- Integration commit `c29de6d` has both `e848d85` and `0b5e734` as parents. It was pushed to target `main` as a normal fast-forward from the target's initial commit; no force push or history rewrite was used.

This history records the repository state, not every prompt or implementation decision. The earlier root commit from the other repository is not replaced or misrepresented as work from this session.

## Repository milestones visible in current source

- Public authentication and workspace entry points.
- Supabase schema, RLS, storage, and forward-only migration source.
- Browser investigation Edge Function source with bounded Playwright/CDP execution.
- Shared URL/evidence security helpers and Node built-in tests for SSRF address filtering and credential redaction.
- Public login showcase assets and a narrated product workflow demonstration.

These describe current repository contents, not proof of live deployment or exact chronology.
