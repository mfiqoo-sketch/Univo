# UNIVO

**One World. One Connection.**

UNIVO is a mobile-first platform concept designed to connect people, local businesses, services, and commerce in one place.

## Project status

This repository contains an evolving frontend prototype and backend starter. It is not yet a live marketplace. The website currently demonstrates the interface with sample content; global search, AI search, user accounts, messaging, payments, delivery, and external marketplace integrations are not live.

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

## Current website

Open `index.html` in a browser or visit the GitHub Pages deployment. Search, category filters, assistant interactions, and navigation are currently frontend demonstrations using sample content only. The website is not yet connected to the backend API, and no real orders or payments are processed.

## Backend starter

The Fastify API source and local setup instructions are in [backend/README.md](backend/README.md). Implemented route foundations include health/readiness checks, public categories, published listing and business discovery, authenticated business submission, and admin moderation. The database migrations have not been applied to a live database, no production backend is configured, and account activation remains incomplete. Therefore, database-backed routes are not yet available to website visitors.

## Project documentation

- [Product blueprint](docs/PRODUCT_BLUEPRINT.md)
- [Technical architecture](docs/TECHNICAL_ARCHITECTURE.md)
- [Initial data model](docs/DATA_MODEL.md)
- [Initial API contract](docs/API_CONTRACT.md)

## Development approach

Build a useful, secure foundation first. Add real backend services and integrations incrementally, with user consent, provider terms, security reviews, and clear operating costs.
