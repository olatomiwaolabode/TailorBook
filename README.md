# TapeVault

A monorepo for tailoring studios to manage customers, measurements, orders and payments.

## Structure

- `frontend/`: Next.js application, server actions, database access, migrations, and tests.
- `backend/`: standalone Fastify API service, currently providing `GET /health`.

The existing business flows still run through Next.js server actions. The backend is an independent starting point and is not yet connected to those flows.

## Stack

- Next.js App Router, React and strict TypeScript
- Neon PostgreSQL with server-side Better Auth sessions
- PostgreSQL tenant schema with application-level tenant scoping
- Responsive Material Design 3-inspired interface with light and dark themes

Customer records, customer history, order, measurement and payment creation,
and the dashboard use tenant-scoped Neon data. Some operational list pages
remain a UI foundation; they intentionally do not display invented business
data.

## Local setup

```bash
npm install
cp frontend/.env.example frontend/.env.local
npm run dev:frontend
```

Run the API in a second terminal with `npm run dev:backend` (default: `http://localhost:4000`). The frontend runs at `http://localhost:3000`.

Set these values in `frontend/.env.local`:

- `DATABASE_URL`: your Neon PostgreSQL connection string.
- `BETTER_AUTH_SECRET`: a long random secret used to sign sessions.
- `BETTER_AUTH_URL`: the canonical app origin used by Better Auth.
- `NEXT_PUBLIC_SITE_URL`: the canonical app origin, such as `http://localhost:3000`.
- `SERVER_ACTION_ALLOWED_ORIGINS`: optional comma-separated trusted origin hosts
  for reverse proxies that send a different `Origin` and forwarded host.
- `RESEND_API_KEY` and `EMAIL_FROM`: optional Resend configuration for verification and recovery emails.

## Neon setup

1. Create a Neon project and database.
2. Run `npm run db:migrate` to apply the tracked SQL migrations. The runner
   refuses to initialize an unknown non-empty public schema.
3. Set `DATABASE_URL` and `BETTER_AUTH_SECRET` in every deployment environment.
4. Set `NEXT_PUBLIC_SITE_URL` to that environment's exact canonical origin.
5. Configure `RESEND_API_KEY` and `EMAIL_FROM` for production email delivery.

New signups create their Better Auth account and TapeVault profile, business,
Owner role and membership through the Neon-backed registration action.

## Validation

```bash
npm run lint
npm test
npm run build
```

The Neon migration must be applied and tested against the deployment database;
those remote operations are not run from this repository checkout.
