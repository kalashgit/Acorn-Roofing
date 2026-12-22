# Acorn Roofing — Interactive Roof Diagnostic

A conversion-focused roofing diagnostic and enquiry platform for Acorn Roofing.

## Stack
- Astro + React + TypeScript
- Tailwind CSS v4 through the Vite plugin
- Supabase PostgreSQL, private Storage and Edge Functions
- Resend email notification adapter
- Vercel planned for static-site hosting

## Development
Requirements: Node.js 20.19+ or 22.12+ and npm.

```bash
npm install
npm run dev
```

Production build and type checks:

```bash
npm run build
```

## Stage 3 setup
1. Create a Supabase project.
2. Run `supabase/migrations/202612230001_stage3_enquiries.sql` in the Supabase SQL Editor.
3. Deploy the `create-enquiry` Edge Function from `supabase/functions/create-enquiry`.
4. Add the public project URL and anon key to the hosting provider's build environment as `PUBLIC_SUPABASE_URL` and `PUBLIC_SUPABASE_ANON_KEY`.
5. Add `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `ENQUIRY_NOTIFICATION_TO`, `EMAIL_FROM` and optionally `SITE_ORIGIN` as Edge Function secrets. Never put service-role or Resend keys in browser variables or Git.
6. Set `SITE_ORIGIN` to the exact production origin to restrict browser CORS.

The service-role key bypasses RLS and must remain exclusively in Supabase Edge Function secrets. The photo bucket is private. Enquiry inserts and photo uploads are performed by the Edge Function; anonymous browser clients have no direct table write policy.

## Admin provisioning
Create the intended admin user through Supabase Auth, then promote that user's UUID in the SQL Editor:

```sql
insert into public.profiles (id, role)
values ('YOUR_AUTH_USER_UUID', 'admin')
on conflict (id) do update set role = 'admin';
```

Do not expose the admin UUID or customer data in public source. The `/admin` route uses Supabase Auth, checks the `profiles.role` value and relies on database RLS. Private photos are opened through five-minute signed URLs. The retry-notification Edge Function independently verifies the JWT and admin role.

## Implementation stages
1. **Foundation** — framework, design tokens, page shell and project conventions.
2. **Diagnostic engine** — accessible interactive SVG, diagnostic records, live panel and triage state.
3. **Enquiry capture** — validated submissions, private photo uploads, unique references, status history, notification audit and admin RLS foundation.
4. **Administration and verification** — protected dashboard, notification retry, signed photo access, accessibility, responsive and production checks.

## Source-of-truth constraints
The supplied Acorn Roofing specification is the product brief. Proposed diagnostic wording and urgency mappings require approval from a roofing professional. Do not invent prices, appointments, guarantees, accreditations, customer reviews or company details.

## Repository security
The repository is intentionally public for development access. Do not commit customer information, credentials, private photographs, production exports or other confidential material.

## Stage 4 — Admin control room
- Visit `/admin` after deploying the site and configuring the public Supabase URL and anon key.
- Create an administrator through Supabase Auth, then promote the account in `public.profiles` using the SQL above.
- Apply `supabase/migrations/202612230002_stage4_admin.sql` after the Stage 3 migration.
- Deploy `supabase/functions/admin-retry-notification` to enable email retry from an enquiry record.
- Admin users can search/filter enquiries, inspect customer details, change statuses, open short-lived signed photo URLs and retry email notifications.
- The dashboard does not bypass RLS; all records remain protected by the database policies.
