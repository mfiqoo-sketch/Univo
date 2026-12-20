# UNIVO Initial Data Model

This is a logical starting model for the first backend. It is not a production database migration yet. IDs should be opaque UUIDs; timestamps are UTC.

## Identity
- users: id, email/phone login identifiers, password_hash or external_auth_id, status, created_at
- user_profiles: user_id, display_name, avatar_object_key, preferred_language, preferred_currency, country_code
- privacy_settings: user_id, discoverability, contact_visibility, location_sharing, marketing_consent
- roles: id, name
- user_roles: user_id, role_id
- consent_records: id, user_id, purpose, policy_version, decision, created_at

Never expose login identifiers, password hashes, private addresses or internal risk flags in public profile responses.

## Business and provider profiles
- businesses: id, owner_user_id, name, description, country_code, verification_status, status
- business_locations: id, business_id, public_area_label, latitude, longitude, exact_address_private
- business_members: business_id, user_id, permission_role
- service_profiles: id, business_id, service_category, service_area, availability_config

Precise coordinates and addresses are private operational data. Only return an approximate area publicly unless the user/provider has chosen to publish an address.

## Catalogue and discovery
- categories: id, parent_id, slug, localized_names
- listings: id, owner_business_id, category_id, listing_type, title, description, status, currency, price_minor, created_at
- listing_media: id, listing_id, object_key, sort_order
- inventory_snapshots: id, listing_id, availability, quantity_optional, observed_at
- listing_attributes: listing_id, attribute_key, value_json

Listings must record whether information is merchant-provided, platform-verified, or imported from a provider, plus source and last-checked time.

## Quotes, carts and orders
- carts: id, customer_user_id, currency, status
- cart_items: id, cart_id, listing_id, quantity, quoted_unit_price_minor
- quotes: id, customer_user_id, merchant_business_id, subtotal_minor, shipping_minor, tax_estimate_minor, platform_fee_minor, total_minor, currency, expires_at, status
- orders: id, customer_user_id, merchant_business_id, quote_id, status, currency, total_minor, created_at
- order_items: id, order_id, listing_snapshot_json, quantity, unit_price_minor
- order_events: id, order_id, from_status, to_status, actor_type, actor_id, reason, created_at

Keep a snapshot of the agreed product description, price, fees and delivery promise on the order. Later catalogue edits must not rewrite historical orders.

## Payments and platform revenue
- payment_attempts: id, order_id, provider, provider_reference, amount_minor, currency, status
- ledger_entries: id, order_id, account_code, direction, amount_minor, currency, provider_reference, created_at
- refunds: id, order_id, payment_attempt_id, amount_minor, reason, status
- commissions: id, order_id, rate_basis_points, amount_minor, currency, status

Use integer minor currency units. Payment webhooks must be authenticated and idempotent. The platform ledger records events; the licensed payment provider processes money.

## Delivery
- addresses: id, user_id, recipient_name, phone_private, address_private, delivery_instructions_private
- shipments: id, order_id, carrier, tracking_reference, status, estimated_delivery_at
- shipment_events: id, shipment_id, event_code, event_description, occurred_at, source

Reveal delivery address only to authorized fulfilment parties when needed to complete that delivery.

## Communication and safety
- conversations: id, type, created_at
- conversation_members: conversation_id, user_id, role, joined_at
- messages: id, conversation_id, sender_user_id, message_type, encrypted_payload_or_body, created_at
- reports: id, reporter_user_id, target_type, target_id, reason, status
- blocks: blocker_user_id, blocked_user_id, created_at
- audit_events: id, actor_type, actor_id, action, target_type, target_id, metadata_redacted, created_at

A future end-to-end encrypted messaging design requires a separate protocol review; do not label ordinary server-stored messages as end-to-end encrypted.

## Integration and AI operations
- providers: id, name, country_coverage, integration_type, terms_url, status
- provider_capabilities: provider_id, capability, enabled, approval_required
- external_items: id, provider_id, external_reference, canonical_listing_id, last_checked_at
- external_orders: id, order_id, provider_id, external_order_reference, status
- ai_action_proposals: id, user_id, action_type, proposed_payload_redacted, approval_status, expires_at
- ai_action_events: id, proposal_id, approval_actor_id, execution_status, provider_result_redacted, created_at

AI action proposals are not authorization. Require a separate authenticated approval from the user before a consequential action executes.

## Data model rules
- Add created_at and updated_at where appropriate.
- Use foreign keys and indexes for ownership, status, category, location and order lookup.
- Apply row-level authorization in the API; never rely only on hidden UI controls.
- Keep private contact and location fields separate from public profile data.
- Define deletion, retention, backup and audit policies before launch.
