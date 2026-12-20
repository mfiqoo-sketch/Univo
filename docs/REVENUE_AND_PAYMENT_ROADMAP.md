# UNIVO Revenue & Payment Roadmap

## Current product decision

The initial UNIVO release will not hold customer funds, issue a wallet balance, or launch a cryptocurrency/token. UNIVO will focus on discovery, referrals, affiliate partnerships, and approved external integrations.

## Phase 1 — Referral and affiliate model

- Help users discover products, merchants, and services.
- Where a merchant or affiliate programme permits it, send the user to the merchant's official checkout or approved partner checkout.
- Attribute referrals using approved tracking links, partner IDs, postbacks, or APIs.
- Disclose affiliate/referral relationships clearly before the user follows a monetized link.
- Record referral clicks and confirmed commission events without collecting unnecessary personal or payment data.
- Treat commission as earned only when the partner confirms it under the programme's terms; returns, cancellations, fraud checks, and attribution windows may affect it.
- Do not promise a commission for every outbound click or purchase.

## Phase 2 — Official integrations

- Build a provider adapter for each approved merchant, affiliate network, booking provider, or local service partner.
- Use official APIs, documented feeds, approved affiliate links, or direct written agreements only.
- Store provider credentials securely in deployment secrets; never place API keys in frontend code or commit them.
- Show supported countries, payment methods, currency, fees, and checkout ownership accurately.
- Where available and permitted, let the provider handle checkout and payment directly.
- Google Pay is one possible payment method, not a universal solution. Availability depends on country, merchant, device, and payment provider. Add other locally supported methods through approved providers.

## Phase 3 — Orders and service payments

Before any direct commerce or bill-payment integration, implement order records, clear user confirmation, provider references, idempotent webhook handling, receipts, cancellations, refunds, support, and reconciliation. Bill, mobile top-up, and utility-payment integrations require a contracted/authorized biller or aggregator and country-specific coverage.

## Deferred — UNIVO Wallet and UNIVO Coin

These are future research items, not part of the initial release.

- Do not represent ordinary referral credits as cash, deposits, stored value, or a transferable token.
- Do not accept or hold customer money on UNIVO's own balance sheet.
- Any future wallet, stored-value product, token issuance, transfer, redemption, exchange listing, or custody feature requires a fresh legal assessment in each target country and any required licensed partners, registrations, or approvals.
- Do not promise token appreciation, exchange listing, liquidity, or investment returns.
- Before any token proposal, define genuine utility, issuance limits, governance, security review, consumer disclosures, and a sustainable economic model.

## Product principles

1. Keep the first release low-cost and focused on useful discovery.
2. Use partner checkout wherever possible; make clear when the user leaves UNIVO.
3. Never imply a payment provider or affiliate partner is integrated until it is actually tested and approved.
4. Show total price, currency, fees, and important terms before the user confirms.
5. Keep user choice and explicit confirmation at every consequential step.
6. Expand country by country only after checking partner coverage and local requirements.

## Current implementation status

This document records the approved product direction. It does not mean affiliate tracking, merchant APIs, payment methods, bill payments, wallet services, or tokens are already implemented or live.
