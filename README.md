# UNIVO

**One World. One Connection.**

UNIVO is a mobile-first platform concept designed to connect people, local businesses, services, and commerce in one place.

## Project status

This repository contains the first frontend foundation and product blueprint. It is a prototype, not a live marketplace. Authentication, messaging, payments, delivery, AI automation, and external marketplace integrations are not connected yet.

## Product principles

- Mobile-first, responsive, accessible interface.
- Premium visual identity with a simple user experience.
- Modular architecture so features can be added independently.
- Privacy by design and minimal collection of personal data.
- Use open-source and free-tier tools where practical.
- Integrate third-party services only through permitted APIs, affiliate programs, or direct agreements.

## Planned modules

1. Discovery and global/local search
2. User and business profiles
3. Marketplace and product listings
4. Local services and bookings
5. Orders, payments, delivery, and tracking
6. Messaging and community
7. AI-assisted customer and merchant workflows
8. International shopping and supplier integrations
9. Trust, safety, moderation, and administration
10. Pro plans and monetization

## Current prototype

Open `index.html` in a browser or deploy this repository as a static website. Current search, category filters, and navigation are frontend demonstrations using sample content only. No real orders or payments are processed.

## Backend starter

The initial Fastify API shell and local setup instructions are in [backend/README.md](backend/README.md). It currently exposes health/status routes only; PostgreSQL, authentication and business features are not connected.

## Project documentation

- [Product blueprint](docs/PRODUCT_BLUEPRINT.md)
- [Technical architecture](docs/TECHNICAL_ARCHITECTURE.md)
- [Initial data model](docs/DATA_MODEL.md)
- [Initial API contract](docs/API_CONTRACT.md)

## Development approach

Build a useful, secure foundation first. Add real backend services and integrations incrementally, with user consent, provider terms, security reviews, and clear operating costs.
