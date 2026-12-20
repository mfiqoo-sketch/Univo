# UNIVO Technical Architecture

## Architecture direction
Start with a **modular monolith** and a well-defined API, not dozens of independent microservices. This keeps early hosting and maintenance costs low while preserving clear module boundaries for future extraction.

## Suggested stack (choose free/open-source options where practical)
- Web client: semantic HTML, modern CSS and TypeScript; responsive PWA first.
- Backend: TypeScript with a maintained server framework (Fastify or NestJS) once the backend phase begins.
- Database: PostgreSQL for users, merchants, catalogues, orders, bookings, payments ledger and audit events.
- Cache and background jobs: Redis-compatible service or a managed queue when actual workload justifies it.
- File storage: S3-compatible object storage with private buckets and expiring signed URLs.
- Search: PostgreSQL full-text and indexes initially; dedicated search engine only when scale and relevance needs justify it.
- Maps/geocoding: provider adapter so the map vendor can be changed; request location only after consent.
- Payments: country-specific licensed payment providers; never store raw card data.
- AI: provider-agnostic model adapter with tool permissions, usage limits and human confirmation gates.

This is a proposed architecture, not a claim that these services are already connected.

## Core modules and boundaries
1. Identity & Access — registration, sessions, roles, consent, account recovery.
2. Profiles — personal and business profiles, privacy settings, verification status.
3. Discovery — global search, local radius, filters, language and currency preferences.
4. Catalog — product and service listings, categories, inventory snapshots.
5. Merchant Operations — storefronts, quotes, availability, order acceptance.
6. Commerce — carts, order state machine, invoices, commissions, refunds and disputes.
7. Payments Ledger — payment intents, provider references, settlements and reconciliation; no card credentials.
8. Fulfilment — addresses, shipping quotes, delivery events, tracking and proof of delivery.
9. Integrations — provider adapters for official APIs, affiliate programs and contracted suppliers.
10. Communication — conversations, messages, attachments, notifications; voice/video later.
11. AI Orchestration — retrieval, translation, support assistance and permitted business tools.
12. Trust & Safety — reports, blocks, moderation, fraud signals and audit trail.
13. Admin & Analytics — operational dashboards, role-controlled actions and aggregate metrics.

## Order lifecycle
Use explicit, auditable states such as:
- draft
- awaiting_customer_confirmation
- awaiting_merchant_confirmation
- payment_pending
- paid
- preparing
- dispatched
- in_transit
- delivered
- completed
- cancelled
- refund_pending
- refunded
- disputed

Every transition must record actor, timestamp, reason and related provider reference. Do not let an AI agent silently move an order into a chargeable or irreversible state.

## Integration adapter contract
Each external provider adapter should declare:
- provider identity and country coverage
- permitted capabilities (search, quote, inventory, create order, cancel, tracking)
- authentication method and secret reference
- rate limits and retry policy
- supported currencies, shipping destinations and return rules
- source attribution / affiliate disclosure requirements
- last successful sync and health status

Use official APIs, approved affiliate feeds, or direct supplier agreements. Where a provider does not permit automation, route the request to a human operations workflow. Never bypass access controls, CAPTCHAs, rate limits or terms of service.

## AI safety and approval rules
AI can search, compare, summarize, translate, draft messages and prepare an order. Require explicit user confirmation before:
- placing an order or making a purchase
- charging or transferring money
- accepting a quote or changing a price
- changing a delivery address
- cancelling an order or issuing a refund
- sharing private contact or location information

Keep an audit record of the proposed action, user approval and provider response. Add spending limits and human review for unusual or high-value activity.

## Privacy and security baseline
- Minimize personal data and define a retention period for each data type.
- Use HTTPS, secure password hashing, session protection and role-based authorization.
- Keep secrets in deployment environment variables or a secret manager; never commit them.
- Encrypt sensitive data at rest where supported and restrict database access.
- Use private object storage and short-lived signed download links.
- Rate-limit authentication and public search endpoints; add abuse detection.
- Provide account export/deletion workflows and clear consent.
- Do not promise screenshot prevention on all devices. Minimize exposure of sensitive information instead.
- Do not claim end-to-end encryption until a reviewed protocol and key lifecycle are implemented.

## Localization
Represent money using integer minor units plus ISO currency code; never use floating-point arithmetic for money. Store timestamps in UTC and display in the user's locale. Country-specific taxes, customs, consumer protection, import restrictions and payment methods must be configured and reviewed before launch in each market.

## Quality and release process
- Separate development, staging and production environments.
- Add automated formatting, linting, unit tests and integration tests.
- Test order-state transitions, permissions, payment webhooks and idempotency.
- Use database migrations and backups before production data exists.
- Monitor errors, latency, failed jobs and integration health.
- Deploy small changes and keep a rollback path.

## Immediate next engineering steps
1. Confirm the static prototype and its mobile layout.
2. Add a TypeScript build and quality checks.
3. Define API contracts and database migrations.
4. Implement authentication and profile privacy.
5. Add a real searchable listing module with moderation.
6. Add order lifecycle before connecting live payments.
