# Development Ledger

## Current stage
Stage 3 — Enquiry capture and backend foundation.

## Completed
- Stage 1 foundation committed on `feat/stage-1-foundation`.
- Stage 2 interactive roof diagram, central five-zone data source, keyboard-accessible hotspots, triage selectors and live scope summary committed.
- Stage 3 customer enquiry form connected to selected diagnostic zone and triage state.
- Server-side Supabase Edge Function validates contact/property data, consent, honeypot and image uploads.
- Enquiries receive unique database-generated references and an initial status-history record.
- Optional photos upload to a private Storage bucket; uploaded file metadata is stored separately.
- Notification attempts are recorded as sent, failed or not configured. Enquiry persistence is independent of email delivery.
- SQL migration adds profiles, enquiries, private photo metadata, status history, notification audit and rate limiting.
- RLS permits admin reads/updates only; anonymous direct table writes are not granted.
- Repository documentation now reflects the user's explicit decision to keep the repository public.

## Files added or changed
- Added `src/components/diagnostic/EnquiryForm.tsx`.
- Added `supabase/migrations/202612230001_stage3_enquiries.sql`.
- Added `supabase/functions/create-enquiry/index.ts`.
- Updated `src/components/diagnostic/DiagnosticExperience.tsx`.
- Updated `src/styles/global.css`.
- Updated `.env.example`, `README.md`, `package.json` and this ledger.

## Configuration still required
- Create Supabase project and apply the migration.
- Deploy the Edge Function and set Supabase secrets.
- Add the public Supabase URL and anon key to the deployment environment.
- Configure Resend API key, verified sender address and notification recipient.
- Create an Auth user and promote its UUID to admin using the SQL in README.
- Build the protected admin dashboard and notification retry controls in Stage 4.

## Security notes
- Service-role key and Resend key are Edge Function secrets only.
- Public repository contains no real credentials or customer data.
- Photo storage bucket is private and direct anonymous table writes are not enabled.
- Public submission rate limit: five requests per 15-minute window per hashed request IP.
- Email failure does not roll back a successfully persisted enquiry.
- Admin dashboard and signed photo viewing are not implemented yet; RLS foundation is in place.

## Verification status
- Existing Stage 1–2 branch head inspected before changes.
- Stage 3 code and migration committed after review of current component structure.
- No Supabase project has been provisioned; migration and Edge Function have not been deployed.
- No npm install, TypeScript check, production build, live form submission or browser/device QA has been run.

## Next
Stage 4: protected admin dashboard, enquiry status management, signed private-photo viewing, notification retry workflow, then end-to-end testing and deployment.
