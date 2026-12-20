# UNIVO API starter

This folder contains the first runnable backend shell. It is intentionally small and does not yet provide accounts, search, orders, payments or messaging.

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
- `GET /api/v1/ready` — currently returns HTTP 503 until a PostgreSQL adapter and real connectivity check are implemented.

A successful health response does not mean the database or business features are ready.

## Safety

- Never commit `.env`, database passwords, API keys or provider secrets.
- Do not connect real payments or customer data to this starter.
- Authentication, authorization, database migrations, rate limiting, audit events and production deployment are future tasks.
