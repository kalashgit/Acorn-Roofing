# Acorn Roofing — Interactive Roof Diagnostic

A conversion-focused roofing diagnostic and enquiry platform for Acorn Roofing.

## Stack
- Astro + React + TypeScript
- Tailwind CSS v4 through the Vite plugin
- Supabase planned for PostgreSQL, Auth and private photo storage
- Vercel planned for deployment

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

## Environment
Copy `.env.example` to `.env` when Supabase integration is configured. Do not commit credentials. The Supabase service-role key must remain server-side and must never be exposed to browser code.

## Implementation stages
1. **Foundation** — framework, design tokens, page shell, project conventions and ledger.
2. **Diagnostic engine** — accessible interactive SVG, central diagnostic records, live panel and triage state.
3. **Enquiry and administration** — Supabase schema/RLS, private uploads, references, notifications and protected admin.
4. **Verification and deployment** — functional, accessibility, responsive, security and production checks.

## Source-of-truth constraints
The supplied Acorn Roofing specification is the product brief. Proposed diagnostic wording and urgency mappings must be reviewed before being represented as definitive technical advice. Do not invent prices, appointments, guarantees, accreditations, customer reviews or company details.

## Repository security
This repository was found to be public during initial setup. Change it to **Private** in GitHub Settings before adding confidential material. Never commit customer information, credentials, private photographs or production exports.