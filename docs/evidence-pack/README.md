# ReplayForge competition evidence pack

This folder records what is present in the repository and what was verified in this session for the GFG × Codex competition. It separates repository evidence from external services that are not currently verifiable.

## Status at the time of this pack

- The React, TypeScript and Vite application has a passing production build.
- The repository is on `main`, at `c5bc469` before this evidence-pack commit, with `origin` set to the public ReplayForge GitHub repository.
- Screenshots, original workflow footage, narration WAV and caption cues are present in `demo-assets/`; screenshots are also bundled into the public authentication showcase.
- Supabase table checks returned HTTP 401 using the local public frontend key; the function endpoint returned 404 and the public bucket listing did not show the evidence bucket. These results do not establish whether the database migrations ran because the API key was rejected.
- Supabase CLI authentication and Vercel CLI authentication are not available in this environment. Browserless credentials are not configured here. No live investigation was run.

## Pack contents

- [Lifecycle coverage](lifecycle-coverage.md)
- [Codex usage and provenance](codex-usage.md)
- [Engineering decisions](engineering-decisions.md)
- [Testing and validation](testing-and-validation.md)
- [Project evolution](project-evolution.md)
- [Artifacts index](artifacts-index.md)
- [Submission checklist](submission-checklist.md)

The official competition rubric with eight lifecycle stage names was not available in project files or independently verifiable from the public program page reviewed. The coverage file leaves those names unfilled rather than guessing.
