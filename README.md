# Aso Atelier

A workspace for tailoring studios to manage customers, measurements, orders and payments.

## Stack

- Next.js App Router, React and strict TypeScript
- Neon PostgreSQL with server-side Better Auth sessions
- PostgreSQL tenant schema with application-level tenant scoping
- Responsive Material Design 3-inspired interface with light and dark themes

Customer records, customer history, order, measurement and payment creation,
and the dashboard use tenant-scoped Supabase data. Some operational list pages
remain a UI foundation; they intentionally do not display invented business
data.

## Local setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Set these values in `.env.local`:

- `NEXT_PUBLIC_SUPABASE_URL`: the Supabase project URL.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: the project's publishable/anon key.
- `NEXT_PUBLIC_SITE_URL`: the canonical app origin, such as `http://localhost:3000`.

No Supabase service-role key is used or needed by the app. Never expose a
service-role key in browser code or commit credentials.

## Supabase setup

1. Back up any existing database and inspect existing records for
   cross-business relationships before applying the tenant-hardening migration;
   it validates composite foreign keys and intentionally fails rather than
   silently correcting inconsistent data.
2. Apply the migrations in order:
   - `supabase/migrations/20261218000000_initial_tailorbook.sql`
   - `supabase/migrations/20261219000000_auth_and_tenant_hardening.sql`
   - `supabase/migrations/20261219010000_customer_management.sql`
   - `supabase/migrations/20261219020000_dashboard_analytics.sql`
   The customer-management migration adds customer history tables, the private
   `customer-assets` storage bucket, tenant-scoped customer directory view, and
   transactional order/measurement creation functions. Back up the database
   before applying it, and verify the resulting policies and functions in a
   non-production project first.
   The dashboard migration adds an authenticated, workspace-scoped analytics
   function and indexes for dashboard delivery and activity queries.
   If the project already has Auth users or business records, explicitly map
   those existing accounts to the correct business membership before launch.
   The provisioning trigger only creates a workspace for newly registered
   accounts and does not guess ownership of existing records.
3. In Supabase Authentication URL Configuration, set the Site URL to the
   deployed origin and add redirect URLs for
   `http://localhost:3000/auth/callback` and
   `https://<your-production-domain>/auth/callback`.
4. Enable email confirmation for the email provider and configure SMTP for
   reliable production delivery. The verification and recovery links return
   through `/auth/callback`.
5. In each deployment environment, set `NEXT_PUBLIC_SITE_URL` to that exact
   environment's canonical origin. Do not use the production URL for local
   development.

New signups create their profile, business, Owner role and membership in one
database trigger transaction. Account deletion is intentionally not exposed
until data-retention and workspace-ownership-transfer rules are decided.

## Validation

```bash
npm run lint
npm test
npm run build
```

The database migration and RLS policies still need to be applied and tested
against the user's Supabase project; those remote operations are not run from
this repository checkout.
