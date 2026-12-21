# Production domains

- Trianox website: https://trianox-nfc.vercel.app/
- Trianox operator console: https://trianox-nfc.vercel.app/#/admin
- Guest website: https://nfc-startup-snowy.vercel.app/
- Restaurant admin: https://nfc-startup-snowy.vercel.app/admin
- Password setup/recovery: `/auth` on the corresponding app domain.

## Trianox environment variables

In the Trianox Vercel project, add these variables for Production, then redeploy:

| Variable | Value |
| --- | --- |
| VITE_SUPABASE_URL | https://fcaxkeovuiseyojhcaeg.supabase.co |
| VITE_SUPABASE_PUBLISHABLE_KEY | The same publishable key used by the restaurant app |
| VITE_RESTAURANT_APP_URL | https://nfc-startup-snowy.vercel.app |

A ready-to-import environment file was prepared outside the website folders at `C:/Users/harsh/AppData/Local/Temp/trianox-vercel-production.env`. It contains only these three frontend settings. Never put a Supabase service-role key in frontend variables.

## Supabase Auth redirects

In Authentication → URL Configuration → Redirect URLs, add these owned production origins while preserving the existing local entries:

```
https://trianox-nfc.vercel.app/**
https://nfc-startup-snowy.vercel.app/**
```

The restaurant callback includes its restaurant slug in the query string; invitations also include `setup=1`. The configured redirect must allow those query parameters. Once saved, request a fresh email from the intended app. Existing expired links cannot be reused.

The Site URL is a fallback; it does not replace the per-app `redirectTo` values. Its current dashboard value has not been inspected or changed during this production-domain check.

## Verified during the domain check

- Guest website loads the published Cave content and its feedback card.
- Restaurant admin sign-in page loads.
- The initial Trianox deployment reported “The operator service is not configured.” The user subsequently added all three environment variables and redeployed; the follow-up results below supersede that initial blocker.
- Deployed operator-api version 4 adds the exact `https://trianox-nfc.vercel.app` origin. Live preflight now returns 200 with that origin; an unknown origin returns 403, and an unauthenticated operator request still returns 401.
- No Vercel environment variables or frontend deployments were changed by this check. Supabase Auth redirect changes remain to be saved in the dashboard.

## Verification after the user's environment update and redeploy

- Owner sign-in succeeded at `https://trianox-nfc.vercel.app/#/admin` using the approved operator account. The dashboard and restaurant detail page loaded the real Cave account from Supabase, including its active manager membership and five-table allowance. No console errors were captured on the operator dashboard.
- Restaurant login and guest preview links point to `https://nfc-startup-snowy.vercel.app` and preserve `restaurant=the-cave`; neither uses localhost.
- The live guest site loads Cave's profile, enabled feedback card, and published menu: six categories and 36 dishes. No console errors were captured during menu verification.
- Both deployed `/auth` routes show the expected recovery screen for expired links.
- Two intentionally invalid Auth verification links returned 303 to the requested production callbacks: `https://trianox-nfc.vercel.app/auth` and `https://nfc-startup-snowy.vercel.app/auth?restaurant=the-cave&setup=1`. Restaurant query parameters were preserved. This confirms the tested redirects are accepted; no reset emails were sent and no password was changed by this check.
- The live restaurant sign-in rejected the earlier test password. Testing stopped at that authentication boundary, pending the user signing in with the current password. Live manager inbox and new guest-feedback delivery have not been reverified after this deployment.
- No restaurant settings, payment records, menu content, or guest feedback records were changed during this follow-up. Fresh-recipient invitation acceptance and a complete production password change remain separate recipient tests.
