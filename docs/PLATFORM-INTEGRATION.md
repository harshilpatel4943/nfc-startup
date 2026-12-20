# Shared platform integration — 20 December 2026

## Connected project and apps
Supabase project: fcaxkeovuiseyojhcaeg (Mumbai).
Both local .env.local files point to this project and contain browser-safe publishable credentials only.
Trianox runs on port 5173. The restaurant guest/manager app runs on port 5174.

Owner email: harshil12ha@gmail.com, confirmed and assigned platform_operators access.
Restaurant test email: harshil4943@gmail.com, assigned only to The Cave.
Passwords are not stored in this document or in source code.

## Access and data flow
- Operator: verified Supabase Auth session -> operator-api -> current platform_operators membership check -> privileged account write.
- Restaurant manager: Auth session -> restaurant_admins membership and active restaurant -> RLS-protected content, drafts, inbox, and image uploads.
- Guest: published, active restaurant -> public menu. Requests and feedback additionally require an active table and its matching access token.
- New restaurant: starts unpublished with no seeded menu or tables. The manager must publish.
- New email: Supabase invitation -> /auth?restaurant=slug&setup=1 -> password setup -> assigned manager workspace.
- Existing confirmed email: reuse that user's existing password and add only the relevant restaurant membership.
- Changing the admin email revokes the previous assignment; the replacement must be invited.
- Invite assignment and revocation use an access version so a late invitation cannot undo revocation.
- Restaurant creation and receipt recording use stable request IDs to avoid duplicates on retries.

## Verified
- 12 live HTTP checks passed with the real owner account and a temporary restaurant. Details: http-integration-results.json.
- 10 database transaction checks passed, including the actual service_role path, cross-tenant denial, quota failures, atomic publication, guest feedback/requests, and revocation.
- Browser: restaurant sign-in, five-table cap, published menu, guest feedback submission, manager feedback review, denial of restaurant-only login in Trianox, image fallbacks, and unavailable/deleted-restaurant handling.
- Image upload from port 5174 passed; the test image was removed.
- Owner email confirmation and password sign-in passed.
- Both app builds passed; sample TypeScript check passed. npm audit reported zero known vulnerabilities after compatible patches.
- Local Auth redirect allowlist entries for localhost and 127.0.0.1 on ports 5173/5174 were saved by the owner and verified in their screenshot.

Temporary restaurant, memberships, menu, table links, payment, guest request, and feedback fixtures were removed. The original Cave restaurant remains: 36 menu items, five tables, two feedback entries. The restaurant manager is not a platform operator.

## Cleanup completed
Removed mock operator credentials/session code, mock restaurant/billing records, shipped demo menu seeds, simulated loyalty card, unused template assets, and notification sound.
Replaced the Cave-specific table limit and seed trigger with per-restaurant enforcement. Removed direct guest feedback insertion, overlapping read policies, and retired loyalty flags.
Preserved real restaurant data, migration history, and stored images. Publishing no longer automatically deletes images that another draft may still reference.

## Operational notes and limits
- The operator and upload Edge Functions are deployed to the connected Supabase project; the frontend apps remain local.
- operator-api handles JWT verification internally, then checks operator membership for every request. Its platform gateway JWT flag is off for that reason.
- The Cave's existing third-party logo/cover links have expired. The local guest UI now falls back cleanly; upload replacement artwork through Restaurant setup.
- Invitation failure and resend handling are implemented. A fresh restaurant invitation to a brand-new recipient, followed by that recipient setting a password, has not been manually completed in this test session. Owner signup confirmation and existing-manager onboarding were tested.
- Physical NFC writing/scanning, printed QR scanning on a phone, production SMTP deliverability, and production deployment have not been tested.
- Auth leaked-password protection remains disabled in the project. This Auth setting is not exposed by the connector.
- The remaining SECURITY DEFINER advisor warnings concern deliberate guest RPCs or membership-checked publishing/acceptance functions. Public table status exposes only a boolean; guest submissions validate tokens and existing rate limits. See https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable and https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection.
- Historical local migration filenames predate this integration and do not all match remote history. The four new migration filenames were synchronized to their applied remote versions. Inspect the live manifest before any future db push; the pilot seed scripts are not safe to replay over live data.

## Local start
Run npm run dev in each project. Both servers bind to 127.0.0.1 and use strict ports.
Use http://localhost:5173/#/admin for Trianox and http://localhost:5174/admin?restaurant=the-cave for the restaurant workspace.
Use one hostname consistently while testing: browser sessions are separate between localhost and 127.0.0.1.

The temporary owner password note was moved outside both website folders to C:/Users/harsh/AppData/Local/Temp/trianox-owner-access-20261220.local.txt. It is not part of the frontend or source repository. Both local dev servers were restarted with their patched Vite versions.

## Password recovery and feedback follow-up — 21 December 2026

- Both apps capture Auth callback state before the SDK clears URL fragments. Recovery/invite callbacks and errors at the site root now open password setup instead of the guest/marketing page. Explicit expired-link errors never reuse an existing signed-in session to show the password form.
- The recovery screen offers a fresh reset email. Restaurant resets keep the requesting origin and restaurant slug; operator resets keep the operator origin. Duplicate reset requests are guarded, and email/network failures are shown.
- Feedback was enabled in both the Cave draft and published service settings. The missing button came from hiding feedback for URLs without a table token. The enabled card now appears in the guest preview; it explains that submission requires scanning a table QR/NFC link. Active table links still open the full feedback form, with the existing server validation unchanged.
- Fixed the sidebar customer link to preserve the current restaurant, and clarified how to test table services in the manager workspace.
- Validation: `node --test tests/auth-callback.test.mjs` passed all 10 cases; restaurant TypeScript checking and both production builds passed. Browser checks passed for preview feedback visibility, scan guidance, the active table feedback form, both expired-link recovery screens, and rejecting an expired callback even with an existing restaurant session.
- Sent one fresh reset email from the local restaurant sign-in. Supabase Auth logs show the callback `http://localhost:5174/auth?restaurant=the-cave` with a 303 redirect. Recipient confirmation and saving a new password are still pending; no password was changed during this test.
- These frontend fixes are local. The existing Vercel deployment has not been updated. Supabase Site URL and redirect allowlist were not changed.
