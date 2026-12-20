# UNIVO API starter

This folder contains the first runnable backend shell. It is intentionally small and does not yet provide accounts, orders, payments or messaging.

## Requirements

- Node.js 22 or newer
- npm

## Run locally

1. Copy `.env.example` to `.env` and adjust local settings if needed.
2. Install dependencies with `npm install`.
3. Start the development server with `npm run dev:api`.
4. Open `http://127.0.0.1:3000/api/v1/health`.

## Routes

- `GET /api/v1/health` — confirms that the API process is running.
- `GET /api/v1/ready` — checks the configured PostgreSQL connection; returns HTTP 503 when the database is missing or unreachable.
- `GET /api/v1/categories` — returns the initial public category taxonomy. Optional `kind` filter: `product`, `service`, `business`, `people`, or `opportunity`. Invalid filters return HTTP 400. This route does not require PostgreSQL.
- `POST /api/v1/businesses` — creates an authenticated business profile submission in `pending_review` status; requires a valid session belonging to an active account. It never publishes a profile automatically.
- `GET /api/v1/admin/businesses/pending` — lists pending business submissions for active admin accounts only.
- `POST /api/v1/admin/businesses/{businessId}/review` — approves or rejects a pending profile; requires admin role and records a review audit event. Rejections require a reason.
- `GET /api/v1/businesses` — returns published public business profile fields only; supports `q`, `category`, `country` (two-letter code), `city`, `limit` and `offset`. Search covers name, description, category and city. Private address/contact fields are not returned. Requires PostgreSQL and returns HTTP 503 if no database is configured.
- `GET /api/v1/discover` — combines published products, services, businesses and public people profiles in one result stream; supports `q`, `type`, `category`, `country`, `city`, `limit` and `offset`. Private business addresses are excluded. Requires PostgreSQL and returns HTTP 503 if no database is configured.
- `GET /api/v1/listings` — returns published listings only. Supports optional `q` full-text-style substring matching across title, description, category and city, plus `type`, `category`, `country`, `city`, `limit` and `offset` filters. Search text is parameterized and limited to 120 characters. Requires PostgreSQL and returns HTTP 503 if no database is configured.

## Database foundation

The initial schema is in `migrations/001_initial_schema.sql`. It has not been applied to a live database. Review `migrations/README.md` before applying it. A guarded migration runner is available as `npm run db:migrate`; it applies numbered migrations in order with per-file transactions, a PostgreSQL advisory lock and checksum tracking. Configure `DATABASE_URL` only in a private local/deployment environment; never commit real credentials.

A successful health response does not mean the database or business features are ready. The categories route is a small live API feature. The listings discovery route is implemented but needs a configured PostgreSQL database and published listing records before it can return real marketplace results. Listing creation and seller authentication are not enabled yet.

## Safety

- Never commit `.env`, database passwords, API keys or provider secrets.
- Do not connect real payments or customer data to this starter.
- Contact verification, account activation, rate limiting, audit events and production deployment are future tasks. Business submission checks active session ownership server-side, but cannot be used until the authentication activation workflow is completed. Catalog, listings and business discovery route tests run as part of `npm run check`.

## Authentication foundation

Initial register, login and logout routes are scaffolded in `src/auth.ts`. They remain disabled by default (`AUTH_ENABLED=false`). Registration stores a scrypt password hash and creates a pending account; login is restricted to active accounts. Contact verification, activation workflow, rate limiting, session identity middleware, password recovery and production security review are not implemented. Do not enable these routes on a public deployment yet.

The session migration is `migrations/002_user_sessions.sql`. Business moderation uses `migrations/004_business_moderation.sql`, which adds explicit admin roles and a review audit table. Apply migrations in numeric order after a reviewed backup. New accounts default to the ordinary `user` role; grant `admin` only through a trusted private database operation documented in `migrations/README.md`.

## Unified global discovery

`GET /api/v1/discover` combines published products, services and business profiles into one location-aware result stream. Supported query parameters are `q`, `type` (`product`, `service`, `business`, or `people`), `category`, `country` (two-letter code), `city`, `limit` (1–50), and `offset`. Results use a shared shape with `kind`, `title`, `description`, category, location, and optional price/currency fields. Business private addresses are never included. The endpoint requires the configured PostgreSQL database and returns 503 while it is unavailable. It is an API foundation; the GitHub Pages preview is not yet connected to a live backend or populated database.

