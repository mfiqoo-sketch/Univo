# UNIVO backend hosting preview

This repository includes a Render Blueprint for a **temporary preview deployment** of the Fastify API.

## What it configures

- Node.js web service using the repository's Node 22 engine.
- Build: `npm install && npm run build:api`.
- Start: `npm run start:api`.
- Health check: `/api/v1/health`.
- Binds to `0.0.0.0`, as required by hosted web services.
- Keeps authentication disabled.
- Declares `DATABASE_URL` as a private, dashboard-supplied environment variable; no database credential is stored in Git.

## Database plan

Neon is the proposed PostgreSQL provider for the first development database. Create a database only when an authorized adult/project owner is ready to manage the provider account and its terms. Add the connection string privately as the Render service's `DATABASE_URL` environment variable. Never paste it into chat, source files, GitHub commits, or screenshots.

Before running `npm run db:migrate`, review `backend/migrations/README.md` and verify the target database. Migrations have **not** been run against a live database.

## Important free-tier limitations

Render's free web service spins down after 15 minutes without inbound traffic and can take about a minute to start again. Render says free instances are for testing and hobby projects, not production. The UNIVO API should therefore be treated as a preview only on this plan.

Do not enable public account registration, payments, messaging, or real customer data on this deployment. Authentication remains disabled. The health endpoint only confirms that the API process is running; `/api/v1/ready` separately checks database readiness.

## Later production checklist

- Choose a supported paid hosting plan with suitable uptime and monitoring.
- Configure a managed PostgreSQL database and private connection string.
- Back up the database and test restore procedures.
- Apply reviewed migrations.
- Complete account verification, activation, rate limiting, session security, privacy review and security testing.
- Connect the frontend only after API CORS, domain and authentication policies are reviewed.
