# UNIVO API Contract (Initial Draft)

**Status:** Design contract only. These endpoints are proposed and are not live.

## 1. API conventions

- Base path: `/api/v1`
- Transport: HTTPS only.
- Request and response bodies: JSON, UTF-8.
- IDs: opaque UUIDs; clients must not infer meaning from them.
- Timestamps: ISO 8601 in UTC.
- Money: integer minor units plus ISO 4217 currency code (for example, `amount_minor: 12500`, `currency: "PKR"`). Never use floating-point values for money.
- Pagination: cursor-based; responses include `items` and `next_cursor`.
- Filtering and sorting must be allow-listed by each endpoint.
- Mutating requests should accept an `Idempotency-Key` where duplicate submission could create a second resource or charge.

## 2. Standard response shapes

Successful collection:
```json
{
  "items": [],
  "next_cursor": null
}
```

Successful resource:
```json
{
  "data": {}
}
```

Error:
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request could not be processed.",
    "request_id": "opaque-request-id",
    "field_errors": {}
  }
}
```

Do not return stack traces, secrets, internal provider responses, or private data in client-facing errors.

## 3. Identity and sessions

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| POST | `/auth/register` | Create an account | Public; abuse controls |
| POST | `/auth/login` | Start a session | Public; rate-limited |
| POST | `/auth/logout` | End current session | Signed-in |
| POST | `/auth/refresh` | Rotate/refresh session | Valid refresh credential |
| POST | `/auth/password/forgot` | Request account recovery | Public; non-enumerating |
| POST | `/auth/password/reset` | Complete recovery | Valid one-time token |
| GET | `/me` | Read current account | Signed-in |
| PATCH | `/me` | Update permitted account fields | Signed-in |
| GET | `/me/privacy` | Read privacy settings | Signed-in |
| PATCH | `/me/privacy` | Change privacy settings | Signed-in |

Security requirements:
- Use a maintained password-hashing algorithm and secure session handling.
- Never reveal whether an email/phone is registered in recovery responses.
- Verify email or phone before enabling sensitive account actions.
- Enforce role and ownership checks on the server, not only in the UI.

## 4. Profiles and businesses

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| GET | `/profiles/{profile_id}` | Read public profile fields | Public fields only |
| PATCH | `/profiles/me` | Update own profile | Owner |
| POST | `/businesses` | Create business profile | Signed-in |
| GET | `/businesses/{business_id}` | Read public business profile | Public fields only |
| PATCH | `/businesses/{business_id}` | Update business profile | Owner/staff with permission |
| POST | `/businesses/{business_id}/members` | Invite/manage staff | Business owner/admin |

Private contact details, precise addresses, verification documents and account data must never be exposed through public profile responses. Staff permissions must be scoped and revocable.

## 5. Discovery and listings

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| GET | `/search` | Search public profiles, businesses, products and services | Public; rate-limited |
| GET | `/categories` | List supported categories | Public |
| POST | `/listings` | Create product/service listing | Signed-in; moderation |
| GET | `/listings` | Browse approved listings | Public |
| GET | `/listings/{listing_id}` | Read listing | Public if published |
| PATCH | `/listings/{listing_id}` | Edit own listing | Owner/staff |
| POST | `/listings/{listing_id}/report` | Report a listing | Signed-in |

Search may accept a text query, category, country/city and an optional radius. Request precise device location only after clear user consent. Do not return a user's exact location in search results. Search ranking must not imply that sample/demo content is live inventory.

## 6. Enquiries, quotes and orders

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| POST | `/enquiries` | Send a buyer enquiry to a seller | Signed-in |
| POST | `/quotes` | Seller creates a quote | Seller/staff |
| POST | `/quotes/{quote_id}/accept` | Customer accepts a quote | Quote owner; explicit confirmation |
| POST | `/orders` | Create an order from confirmed terms | Buyer; explicit confirmation |
| GET | `/orders` | List orders visible to current user | Signed-in |
| GET | `/orders/{order_id}` | Read an order | Buyer/seller with access |
| POST | `/orders/{order_id}/cancel` | Request cancellation | Authorized participant; policy check |
| POST | `/orders/{order_id}/disputes` | Open a dispute | Authorized participant |

Order creation must preserve the agreed items, quantity, price, currency, fees, delivery terms and seller identity as a snapshot. Every state transition records the actor, time and reason. Use the documented order lifecycle in the technical architecture.

## 7. Payments and provider webhooks

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| POST | `/orders/{order_id}/payment-intents` | Ask a licensed provider to prepare payment | Buyer; explicit confirmation |
| GET | `/orders/{order_id}/payments` | Read payment status | Authorized participant |
| POST | `/webhooks/payments/{provider}` | Receive provider event | Provider signature required |

Payment rules:
- Never collect or store raw card numbers, security codes or banking passwords.
- Verify webhook signatures and provider event timestamps.
- Store provider event IDs and process each event idempotently.
- Do not mark an order paid based only on a browser redirect.
- Reconcile provider settlements and refunds against an internal ledger.
- Payment availability, fees, licensing and compliance must be reviewed country by country before activation.

## 8. Fulfilment and communication

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| POST | `/orders/{order_id}/delivery-quotes` | Request delivery options | Authorized participant |
| GET | `/orders/{order_id}/tracking` | Read tracking events | Authorized participant |
| GET | `/conversations` | List conversations | Signed-in |
| POST | `/conversations` | Start an allowed conversation | Signed-in |
| GET | `/conversations/{conversation_id}/messages` | Read messages | Conversation member |
| POST | `/conversations/{conversation_id}/messages` | Send a message | Conversation member |
| POST | `/users/{user_id}/block` | Block a user | Signed-in |
| POST | `/reports` | Submit a safety report | Signed-in |

Attachments must use private object storage and short-lived upload/download authorization. Enforce file size/type limits and malware scanning. Voice/video calling is a later phase, not part of the initial API.

## 9. AI-assisted actions

AI endpoints, when introduced, may search, summarize, translate and prepare drafts. Any action that places an order, spends money, accepts a quote, changes an address, cancels, refunds or shares private contact/location information must pause for clear user approval.

An approval record should bind:
- the exact action and target resource
- the price/currency or data to be shared, if applicable
- the user who approved it
- the time and expiry of approval
- the eventual provider/result reference

Approval for one action must not be reused for a materially different action.

## 10. Authorization, privacy and operational controls

- Apply deny-by-default authorization and verify resource ownership on every private endpoint.
- Use rate limits, abuse detection, request IDs and security audit events.
- Validate all input on the server; encode output safely.
- Keep credentials in a secret manager/environment, never in source control.
- Define data retention, export and deletion workflows before launch.
- Keep development, staging and production credentials/data separate.
- Document API changes and maintain backward compatibility for released clients.

## 11. Implementation order

1. Health/status endpoint and configuration validation.
2. Registration, login, session lifecycle and `/me`.
3. Profile privacy and business ownership.
4. Public categories, listings and search.
5. Enquiries and quotes.
6. Order state machine and audit history.
7. Payment provider adapter and signed webhooks, only after legal/provider review.
8. Messaging, delivery and AI-assisted workflows.

**Reminder:** This document defines a safe starting contract. It does not mean any endpoint, payment rail, AI action or integration is implemented or available to users.
