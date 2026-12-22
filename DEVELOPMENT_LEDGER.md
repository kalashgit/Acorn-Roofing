# Development Ledger

## Current stage
Stage 2 — Interactive SVG and diagnostic engine.

## Completed
- Stage 1 foundation committed on `feat/stage-1-foundation`.
- Added one central `DIAGNOSTIC_NODES` source of truth for all five zones.
- Added accessible interactive SVG using the specified viewBox and exact hotspot coordinates.
- Added keyboard-operable diagnostic hotspots, selected states, leader labels and Zone 05 leak animation.
- Added live diagnostic panel with warning signs, proposed inspection protocol and dispatch category.
- Added connected property, issue, urgency and postcode selectors.
- Added dynamic scope summary.
- Added mobile CALL 24H / FLAG LEAK bar; FLAG LEAK selects Zone 05 and Active Leak (ASAP).
- Added reduced-motion handling and responsive layouts.

## Files added or changed
- Added `src/data/diagnostic-nodes.ts`.
- Added `src/components/diagnostic/DiagnosticExperience.tsx`.
- Updated `src/pages/index.astro`.
- Updated `src/styles/global.css`.
- Updated this ledger.

## Technical content status
The supplied brief specifies zone names and coordinates but does not include the full five diagnostic records. Descriptions, warning signs, protocols and dispatch categories are proposed working copy and explicitly marked for professional approval. They must not be treated as a definitive diagnosis or guaranteed dispatch time.

## Tests performed
- GitHub branch and Stage 1 files inspected.
- Stage 2 files committed and fetched back for existence verification.
- No npm install, TypeScript check, production build, browser interaction test or device test has been run.

## Outstanding
- Run dependency installation and `npm run check` / `npm run build`.
- Test SVG hotspot pointer and keyboard interactions, selector synchronisation, action summary and mobile sticky actions at desktop/tablet/iPhone widths.
- Confirm diagnostic technical content and urgency/dispatch mapping with a roofing professional.
- Stage 3: Supabase schema/RLS, private photo uploads, enquiry submission, atomic reference generation, notification adapter and protected admin.
- Confirm notification provider and recipient.

## Next task
Run local/CI verification of Stage 2, then implement the real enquiry and backend workflow in Stage 3.
