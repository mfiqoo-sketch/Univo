# UNIVO Referral Tracking — Technical Design

## Purpose

Provide a privacy-conscious way to attribute visits and confirmed outcomes to approved UNIVO referral or affiliate partnerships. This is a design specification only; no live affiliate provider or commission tracking is connected yet.

## Core records

### Partner
- Internal partner ID and legal/business display name.
- Partner type: merchant, affiliate network, booking provider, service provider.
- Contract/approval status and permitted countries.
- Supported integration type: approved link, API, feed, or direct agreement.
- Commission terms reference, attribution window, and effective dates.
- Secret references stored outside source control; never store raw credentials in this record.

### Offer
- Partner ID, offer title, category, destination URL or provider offer ID.
- Country availability, currency code, price freshness timestamp when supplied.
- Affiliate disclosure text and required attribution parameters.
- Active, paused, expired, or removed status.

### Referral event
- Random, non-sequential event ID.
- Offer and partner IDs.
- Event type: impression, click, provider conversion callback, reversal.
- UTC timestamp and coarse country/locale only when necessary and lawfully available.
- Consent and disclosure version where applicable.
- Do not store card data, bank details, passwords, or unnecessary precise location/device fingerprints.

### Commission event
- Partner's external transaction reference, protected against duplicate processing.
- Status: pending, approved, reversed, payable, paid, rejected.
- Amount as integer minor units and ISO 4217 currency code.
- Commission rule/version and partner confirmation timestamp.
- Reconciliation notes and audit metadata.

## User journey
1. User sees an offer with source and any affiliate relationship clearly disclosed.
2. User chooses to continue to the partner's official checkout.
3. UNIVO creates a random referral ID and appends only partner-approved tracking parameters.
4. The partner handles checkout and payment; UNIVO does not receive or store customer payment credentials or funds.
5. The partner reports a conversion through an approved API, signed webhook, postback, or partner report.
6. UNIVO verifies the source, validates the signature where supported, checks idempotency, and records a pending commission.
7. The partner later confirms, adjusts, or reverses the commission under the contract.
8. Admin reporting shows aggregate clicks, confirmed conversions, reversals, and commission by partner/currency.

## Security and integrity requirements
- Only activate a partner after contract/program approval and country eligibility checks.
- Validate webhook signatures and timestamps; reject replayed or malformed callbacks.
- Enforce idempotency using partner ID plus external transaction reference.
- Rate-limit public referral endpoints and detect automated abuse.
- Never trust client-submitted commission amounts or conversion status.
- Keep a complete audit trail for admin changes and partner reconciliation.
- Restrict partner/admin functions with role-based access and MFA where available.
- Keep secrets in environment variables or a managed secret store, never in browser code or Git.
- Minimize analytics data and apply a documented retention period.

## API shape (future contract, not implemented)
- GET /api/v1/offers — list currently approved offers for a country/category.
- POST /api/v1/referrals — create a referral event and return an approved destination URL.
- POST /api/v1/webhooks/partners/:partnerId/conversions — accept authenticated partner conversion events.
- GET /api/v1/admin/partners — restricted partner management.
- GET /api/v1/admin/commissions — restricted commission reconciliation and reporting.

Public endpoints must not expose partner secrets, internal commission rules, customer identities, or unverified earnings. Admin endpoints require authenticated, authorized staff sessions.

## Money and currency rules
- Store amounts as integer minor units with an ISO 4217 currency code; never use floating-point arithmetic.
- Keep each partner-reported currency intact. Do not imply that a referral commission is a user wallet balance.
- Any reporting conversion into a base currency must store the FX source, rate, and timestamp separately.
- Do not promise fixed exchange rates or guaranteed earnings.

## Launch checklist
- Signed agreement or approved affiliate programme.
- Permitted country, category, tracking method, and disclosure wording confirmed.
- Test links and test conversion callbacks verified.
- Privacy notice and retention rules reviewed.
- Webhook signature and duplicate-event tests passed.
- Reconciliation and reversal workflow tested.
- Partner marked active only after all checks pass.

## Status

This document is a design only. Referral links, partner accounts, conversion callbacks, commission reporting, and payouts are not live. UNIVO must not claim a commission has been earned until the partner confirms it under the applicable terms.