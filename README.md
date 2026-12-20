# Restaurant guest and manager app
React + TypeScript + Vite. Restaurant profiles, menus, drafts, table links, requests, and feedback use Supabase.

## Run locally
1. Run npm ci.
2. Copy .env.example to .env.local and fill in the connected Supabase URL and publishable key.
3. Run npm run dev.

Guest preview: http://localhost:5174/?restaurant=the-cave
Restaurant admin: http://localhost:5174/admin?restaurant=the-cave
Account setup/recovery: http://localhost:5174/auth

The restaurant query selects a venue. VITE_RESTAURANT_SLUG is the fallback slug, currently the-cave. Copy actual table links from Tables & NFC: each includes restaurant, table, and a private per-table token. A preview URL without that token cannot send guest requests or feedback.

## Daily workflow
An operator creates the restaurant and assigns its manager from the separate Trianox app. The manager signs in, creates menu categories and dishes, adds tables within the allowance, and publishes. Saving a draft does not change the public menu. Guest service switches also take effect on publication.

The same copied URL works in an NFC tag and a printed QR code. Pausing or retiring a table takes effect after publishing. Retiring a table permanently invalidates its current link; recreating that table number produces a new token.

Requests appear in the guest inbox and expire after five minutes. Feedback remains until explicitly removed; managers can mark it reviewed. Realtime updates have a polling fallback.

## Verification
npx tsc --noEmit
npm run build

See docs/PLATFORM-INTEGRATION.md for test evidence and backend setup. The SQL test in supabase/tests/platform-integration.sql uses transaction-local fixtures and ends with ROLLBACK.

## Structure
- src/pages: guest pages
- src/features/admin: restaurant manager workspace
- src/data/restaurantSetup.ts: shared setup types and empty initial state
- src/lib/restaurantCloud.ts: Supabase integration
- supabase/functions: operator API and image uploads
- supabase/migrations: schema changes
- docs: integration evidence and live migration manifest

## Deployment
Both apps are being tested locally against the existing Supabase project. No frontend deployment was performed.
The included Vercel rewrites support /admin and /auth. Configure production environment variables, Auth redirect URLs, and the Edge Function origin allowlists before deploying. Uploads use the restaurant-assets bucket and accept JPEG, PNG, or WebP up to 5 MB.
Do not run the old pilot seed scripts against the connected database. The existing project has historical migrations whose remote timestamps differ from older local files; review docs/live-migration-history.json and reconcile history before using db push or recreating the database.
