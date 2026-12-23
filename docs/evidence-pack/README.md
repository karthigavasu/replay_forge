# ReplayForge competition evidence pack

This folder records what is present in the repository and what was verified in this session for the GFG × Codex competition. It separates repository evidence from external services that are not currently verifiable.

## Status at the time of this review

- The React, TypeScript and Vite application has a passing production build.
- The official deployment repository is `https://github.com/karthigavasu/replay_forge`. Its existing `e848d85` root was preserved and merged with the ReplayForge history; the verified integration commit was `c29de6d` before the current readiness updates.
- Screenshots, original workflow footage, narration WAV and caption cues are present in `demo-assets/`; screenshots are also bundled into the public authentication showcase.
- Prior read-only Supabase table checks returned HTTP 401 using local public frontend configuration; the function endpoint returned 404 and the public bucket listing did not show the evidence bucket. These results do not establish whether migrations ran because the table API request was rejected.
- Supabase CLI authentication and Vercel CLI authentication are not available in this environment. Browserless credentials are not configured here. No live authenticated investigation was run.
- Seven local Node tests now cover required/optional investigation fields, URL allowlisting, special/private address blocking and evidence redaction. They do not replace live network-level SSRF validation or two-user RLS tests.

## Pack contents

- [Lifecycle coverage](lifecycle-coverage.md)
- [Codex usage and provenance](codex-usage.md)
- [Engineering decisions](engineering-decisions.md)
- [Testing and validation](testing-and-validation.md)
- [Project evolution](project-evolution.md)
- [Artifacts index](artifacts-index.md)
- [Submission checklist](submission-checklist.md)

The official competition rubric with eight lifecycle stage names was not available in project files or independently verifiable from the public program page reviewed. The coverage file leaves those names unfilled rather than guessing.
