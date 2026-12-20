# UNIVO Product Blueprint

## Vision
**UNIVO — One World. One Connection.**

UNIVO is intended to become a trusted, mobile-first global platform that connects people with the people, products, businesses, services, and opportunities they need. The ambition is broad, but delivery must be phased and validated with real users.

## The six core pillars
These six pillars define the product's main identity and receive the highest product and engineering priority. Supporting capabilities may exist behind the scenes or remain out of the initial navigation until they are ready.

### 1. Global Connection
- People profiles, friend/follow connections, groups, and community spaces.
- Messaging and sharing, with voice/video considered in later releases.
- Friendly, inclusive community experience with clear conduct rules.
- Privacy controls, report, block, moderation, appeals, and account safety.

### 2. UNIVO AI Assistant
- A distinct, easy-to-find AI entry point for text and voice requests.
- Understand natural-language requests and help search across all six pillars.
- Give location-aware results for the selected area, city, country, or worldwide scope.
- Compare relevant options, explain results, translate, and help users contact providers.
- Prepare bookings, purchases, and other actions, but require explicit confirmation before consequential actions.
- Clearly distinguish verified facts, merchant-provided details, external references, estimates, and AI-generated suggestions.

### 3. Global Buy & Sell
- Individual and business seller accounts, storefronts, product listings, and catalogues.
- New and used products, seller enquiries, saved items, and transparent price comparisons.
- Local marketplace first, with country and international discovery as the product expands.
- External product discovery through authorized APIs, affiliate programmes, supplier feeds, or direct agreements.
- Clearly identify the original seller/source and send users to the authorized purchase flow where required.
- Earn commissions only through disclosed, permitted affiliate, referral, marketplace, or transaction agreements.

### 4. Local Services
- Discover nearby shops, restaurants, repair technicians, professionals, and service providers.
- Provider profiles, service areas, availability, enquiries, quotes, and bookings.
- Start with a small set of useful categories in the launch area; expand based on demand.
- Reviews should be tied to genuine completed interactions where possible.

### 5. Payments & Delivery
- Cart, order confirmation, payment-provider checkout, receipts, order status, and support.
- Delivery options, tracking, proof of delivery, cancellations, refunds, and dispute workflows.
- Commission and merchant settlement ledger.
- Use licensed payment providers; never store raw card details or imply UNIVO itself holds funds unless legally and operationally authorized.
- Show fees, currency, delivery estimates, taxes, and uncertainty before confirmation.

### 6. Community & Opportunities
- Interest-based communities, learning and skill sharing, jobs, collaborations, and business opportunities.
- Local and global discovery with appropriate category and location filters.
- Safety and moderation apply consistently across public posts, groups, listings, and opportunity notices.

## Shared intelligence: UNIVO Smart Engine
A common recommendation and discovery layer supports all six pillars.

### Personalization signals
Use only appropriate, disclosed, and permitted signals such as:
- Searches and interactions inside UNIVO.
- Followed categories, saved items, and voluntarily stated interests.
- Approximate or precise location only with the user's permission and controls.
- Language, selected country/region, and current search intent.

### Ranking principles
- Relevance to the current request and expressed interests.
- Nearby results first when location is enabled and proximity is useful.
- Expand from neighbourhood to city, country, and global results.
- Quality, freshness, availability, seller/provider trust, and transparent pricing.
- Clearly labelled sponsored placements; payment must not secretly override organic relevance.
- Diversity and useful discovery, so users are not trapped in a narrow recommendation loop.
- User controls to view, edit, reset, or turn off personalization and location-based ranking.

UNIVO must not read another app's private search history or monitor a phone continuously. Recommendations are based on activity within UNIVO and other data only where the user has clearly consented and the source permits it.

## External marketplace and supplier integrations
- Integrate only through official APIs, affiliate programmes, approved feeds, contracts, or other expressly permitted methods.
- Respect source terms, attribution, pricing/availability limits, rate limits, and required redirect or checkout flows.
- Do not scrape or copy listings where prohibited, bypass access controls, or claim a third-party item is sold by UNIVO.
- Show source, last-updated information where available, and a clear route to the original seller.
- Disclose affiliate relationships and commissions.
- If no authorized integration exists, provide a normal outbound reference link only when permitted; do not promise automated import or commission.

## Trust, security, privacy, and legal compliance
- Age-appropriate access and safety controls; clear community standards.
- Account security, role-based access, secure sessions, audit logs, abuse reporting, blocking, moderation, and appeals.
- Collect the minimum data needed; protect personal data and restrict access.
- Location, contact details, and personalization are controlled by the user.
- Do not promise end-to-end encryption, absolute screenshot prevention, or universal verification until implemented and independently reviewed.
- Follow applicable consumer, privacy, marketplace, advertising, payments, employment, and country-specific laws.
- AI recommendations are not guarantees; users see important terms and confirm consequential actions.

## Product experience
- Mobile-first progressive web app, responsive desktop experience, native apps later.
- Premium, calm, simple interface with progressive disclosure.
- Keep the six pillars as the product's primary structure; secondary tools should not overcrowd the home screen.
- A personalized home feed may combine relevant items from the six pillars, with clear controls and labels.
- Accessible design, localization, local currencies, and country-specific availability.

## Delivery strategy
1. **Foundation:** responsive experience, design system, requirements, secure project setup, quality checks.
2. **Launch-area discovery:** accounts, profiles, merchant/provider onboarding, searchable listings, location-aware results, trust and safety.
3. **Buy & Sell workflow:** seller listings, enquiries, quotes, saved items, transparent source links.
4. **Orders and services:** booking/order lifecycle, notifications, support, disputes.
5. **Payments and delivery:** approved provider integration, ledger, refunds, tracking.
6. **AI and Smart Engine:** search assistant, voice interface, recommendations, ranking controls, audit trail.
7. **External integrations:** first permitted affiliate/API/supplier partner, then expand carefully.
8. **Community and global expansion:** groups, opportunities, more categories, countries, languages, and native apps.

Launch one area and a limited number of categories first. Measure repeat use, successful enquiries, completed transactions, trust incidents, and user satisfaction before expanding.

## Current implementation status
The repository contains a static frontend prototype and documentation, plus an initial backend and PostgreSQL foundation. The database migration has not been applied to a live database. Authentication is not enabled for public use. Live recommendations, external marketplace integrations, payments, messaging, AI, and delivery are not connected yet. Sample content must remain clearly identified as demonstration data.
