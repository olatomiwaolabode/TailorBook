# TailorBook
A personalised tailoring management system for managing customers, body measurements, measurement history, clothing orders, and payments — built with Next.js, TypeScript, Tailwind CSS, and Supabase.
# TailorBook

A mobile-first tailoring business management platform for Nigerian fashion businesses.

## Current foundation

- Next.js App Router and strict TypeScript
- Tailwind CSS design system
- Customer, order, measurement, payment, inventory and settings surfaces
- Nigerian Naira, Africa/Lagos and inch/centimetre conventions
- Minor-unit money calculation helpers
- Supabase authentication-ready browser and server clients
- PostgreSQL tenant schema and row-level security migration

## Local setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Configure the Supabase URL and publishable key in `.env.local`. Apply
`supabase/migrations/20261218000000_initial_tailorbook.sql` in the Supabase SQL
editor before enabling production data flows.

The Supabase service-role key must never be placed in browser code.
