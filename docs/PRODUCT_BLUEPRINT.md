# UNIVO Product Blueprint

## Vision
A mobile-first, modular platform that helps people discover and connect with people, products, businesses, services, and opportunities locally and internationally.

## Experience principles
- Mobile-first and responsive; desktop remains fully supported.
- Premium, calm visual design; simple navigation and progressive disclosure.
- Location-aware discovery only with user permission.
- Clear distinction between verified information, merchant-provided details, and unverified listings.
- Transparent total pricing, delivery estimates, fees, refunds, and order status.
- Privacy and security designed into each module.

## Product modules
1. Identity: accounts, profiles, preferences, language, currency, consent.
2. Discovery: search, filters, location radius, city/country/global scope.
3. Marketplace: products, listings, merchants, inventory, saved items.
4. Local services: provider profiles, availability, quote requests, bookings.
5. Commerce: carts, orders, invoices, refunds, commissions, merchant settlement.
6. Logistics: addresses, shipping quotes, delivery partners, tracking, proof of delivery.
7. Global sourcing: supplier catalogue, permitted APIs, affiliate links, direct supplier agreements, import costs and customs information.
8. Communication: in-platform messaging, attachments, notifications, later voice/video.
9. AI operations: search assistance, order summaries, customer support drafts, merchant workflow automation with human approval for consequential actions.
10. Trust and safety: verification, reviews after genuine transactions, reporting, blocking, moderation, dispute handling.
11. Business tools: merchant dashboard, catalogue, stock, order management, analytics.
12. Administration: roles, audit logs, fraud controls, support tools, configuration.
13. Monetization: transaction commission, disclosed service fees, merchant promotion, optional Pro plans.

## Important operating constraints
- Do not promise universal access to every website. Each integration depends on the provider's API, affiliate terms, permission, contract, and technical limits.
- Do not automate purchases or payments without explicit customer confirmation and provider authorization.
- AI may recommend and prepare actions; high-impact actions such as placing orders, charging money, changing delivery addresses, and issuing refunds require explicit authorization and auditable confirmation.
- Never store raw card details. Use a compliant payment provider.
- Screenshot blocking is not absolute; protect sensitive data through access controls, encryption, short-lived links, and careful UI design.
- Location and contact details must be shared only with consent and for a clear purpose.
- Show landed cost estimates with uncertainty; customs, taxes, currency conversion, shipping, and returns can change.
- Start with one launch area and a small number of categories, validate real orders, then expand.

## Delivery phases
### Phase 0 — Foundation
Brand, responsive prototype, product requirements, repository hygiene, accessibility, deployment preview.
### Phase 1 — Local discovery
Accounts, merchant/provider profiles, searchable listings, location-aware results, moderation.
### Phase 2 — Order workflow
Quote requests, merchant acceptance, order status, customer notifications, support and disputes.
### Phase 3 — Payments and logistics
Payment-provider integration, refunds, settlement ledger, delivery partners, tracking.
### Phase 4 — AI assistance
Search assistant, order assistant, support copilot, merchant assistant; approvals and audit trail.
### Phase 5 — Global sourcing
First permitted supplier/affiliate integration, landed-cost calculator, import and returns workflow.
### Phase 6 — Communication and expansion
Messaging, groups, voice/video where feasible, additional categories, countries and mobile app.

## Current state
The repository currently contains a static frontend prototype only. No authentication, database, backend, AI, live location, payment, supplier, chat, or delivery integrations are active.
