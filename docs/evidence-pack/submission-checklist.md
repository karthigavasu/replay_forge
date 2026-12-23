# Submission checklist

| Requirement | Status | Evidence / next action |
| --- | --- | --- |
| Public source repository | Present | [Official deployment repository](https://github.com/karthigavasu/replay_forge); target `main` contains preserved histories through integration commit `c29de6d`. |
| Production frontend build | Passed | `npm run build` passed after current application and Edge Function changes. |
| Security and input unit tests | Passed | `npm test`: 7 tests passed; see `testing-and-validation.md` for limits. |
| Eight official lifecycle stage labels | Pending | Obtain exact rubric wording from competition organizers; do not use placeholders as official labels. |
| ReplayForge source and architecture evidence | Present | `engineering-decisions.md` and source paths in `artifacts-index.md`. |
| Codex prompts, model and reasoning evidence | Partial | This session/model family is documented; historical prompts and reasoning settings are not available in Git. |
| Product demo screenshots and video | Present | Listed in `artifacts-index.md`; media is UI demonstration footage, not proof of live browser execution. |
| Supabase database and RLS live verification | Blocked | Public REST requests returned 401. Correct the project public key/configuration, then run the consolidated verification SQL from `supabase/tests/phase3_verification.sql` in Supabase SQL Editor. |
| Browser investigation deployment | Blocked | Last endpoint check returned 404. Deploy `run-investigation` after Supabase CLI login and setting `APP_ORIGIN` plus a Browserless CDP `BROWSERLESS_WS_ENDPOINT` secret. |
| Live investigation and evidence persistence | Not tested | Requires deployed function, valid auth session, database migrations, private bucket, and Browserless service. |
| Vercel production deployment | Routes respond; latest source not present | `/`, `/workspace.html`, and `/auth/callback` returned 200, but the current login bundle lacked the local project hostname and startup diagnostic. Confirm a successful deployment from latest official `main`. |
| No secret exposure in Git | Recheck before final push | `.env` is ignored and untracked in the current project; repeat a tracked/untracked secret scan before pushing the final readiness update. |

## Before submission

1. Confirm the official eight-stage rubric labels.
2. Confirm the Vercel deployment is built from the official repository's latest `main`, and inspect the safe auth configuration diagnostic.
3. Correct the Supabase public key in the local/Vercel environment without sharing it in chat, and repeat database verification.
4. Confirm the production domain and Supabase Auth Site URL/callback configuration.
5. Configure Browserless and Supabase Edge Function secrets, deploy the function, then run only genuine live investigations for which screenshots/results can be verified.
6. Update this checklist with actual outcomes; keep every uncompleted item labeled honestly.
