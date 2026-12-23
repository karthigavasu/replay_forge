# Submission checklist

| Requirement | Status | Evidence / next action |
| --- | --- | --- |
| Public source repository | Present | [GitHub repository](https://github.com/karthigavasu/ReplayForge); changes from this pack are prepared for push. |
| Production frontend build | Passed | `npm run build`; both Vite HTML entries and media assets emitted. |
| Eight official lifecycle stage labels | Pending | Obtain exact rubric wording from competition organizers; do not use placeholders as official labels. |
| ReplayForge source and architecture evidence | Present | `engineering-decisions.md` and source paths in `artifacts-index.md`. |
| Codex prompts, model and reasoning evidence | Partial | This session/model family is documented; historical prompts and reasoning settings are not available in Git. |
| Product demo screenshots and video | Present | Listed in `artifacts-index.md`; media is UI demonstration footage, not proof of live browser execution. |
| Supabase database and RLS live verification | Blocked | Public REST requests returned 401. Correct the project public key/configuration, then run the consolidated verification SQL from `supabase/tests/phase3_verification.sql` in Supabase SQL Editor. |
| Browser investigation deployment | Blocked | Function endpoint returned 404. Deploy `run-investigation` after Supabase CLI login and setting `APP_ORIGIN` plus a Browserless CDP `BROWSERLESS_WS_ENDPOINT` secret. |
| Live investigation and evidence persistence | Not tested | Requires deployed function, valid auth session, database migrations, private bucket, and Browserless service. |
| Vercel production deployment | Not done | Import the GitHub repository in Vercel and add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`; configure Supabase Auth Site URL and callback allow list to the Vercel domain. |
| No secret exposure in Git | Checked | `.env` is ignored and was not tracked; scans did not identify staged secret material in the initial public push. Re-scan before future pushes. |

## Before submission

1. Confirm the official eight-stage rubric labels.
2. Correct the Supabase public key in the local/Vercel environment without sharing it in chat, and repeat database verification.
3. Deploy the Vercel frontend and record its actual URL.
4. Configure Browserless and Supabase Edge Function secrets, deploy the function, then run only genuine live investigations for which screenshots/results can be verified.
5. Update this checklist with dated evidence and actual outcomes; keep every uncompleted item labeled honestly.
