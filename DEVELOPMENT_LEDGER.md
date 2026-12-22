# Development Ledger

## Current stage
Stage 4 — Admin control room implementation.

## Completed
- Stage 1 foundation, Stage 2 interactive roof diagnostic and Stage 3 enquiry capture/backend foundation committed.
- Stage 4 adds a responsive `/admin` route with Supabase email/password authentication.
- Dashboard verifies the signed-in user and checks `profiles.role = admin` before rendering enquiry data.
- Enquiry register supports status filters, search, counts, detail inspection and status updates.
- Private photos are viewed using five-minute signed URLs after RLS-authorised metadata lookup.
- Notification attempts are visible and can be retried through an Edge Function that independently verifies the JWT and admin profile role.
- Added indexes, updated_at trigger and admin notification insert policy.
- No service-role key is exposed in the browser.

## Files added or changed
- Added `src/components/admin/AdminDashboard.tsx`.
- Added `src/pages/admin.astro`.
- Added `supabase/migrations/202612230002_stage4_admin.sql`.
- Added `supabase/functions/admin-retry-notification/index.ts`.
- Updated `src/styles/global.css`, `package.json`, `README.md` and this ledger.

## Configuration still required
- Create/configure Supabase project and apply Stage 3 then Stage 4 migrations.
- Deploy both Edge Functions and configure Supabase/Resend secrets.
- Add the public Supabase URL and anon key to deployment environment.
- Create an Auth user and promote its UUID to admin.
- Confirm email sender/domain and recipient.
- Configure production SITE_ORIGIN and verify CORS.

## Security notes
- Browser uses only the Supabase anon key; all data access relies on RLS.
- Admin role is checked from the protected profiles table and independently by retry Edge Function.
- Private photos are never made public; signed URLs expire after five minutes.
- Service-role and Resend keys remain server-side secrets.
- Public repository contains no real credentials or customer data.

## Verification status
- Changes are authored against the current Stage 3 repository structure.
- No Supabase project has been provisioned; migrations and functions have not been deployed.
- No npm install, type check, production build, authenticated session, live data query, signed photo or notification retry has been executed.
- Deployment readiness remains unverified until the build and end-to-end checks run.

## Next
Stage 5: run install/type/build checks, resolve integration defects, audit accessibility/mobile behaviour and prepare deployment instructions. Live integration checks require a configured Supabase project and Resend sender.
