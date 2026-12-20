-- UNIVO partner, offer, referral, and commission records.
-- Schema only: no live partner integrations or payouts are enabled by this migration.

CREATE TABLE IF NOT EXISTS partners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  display_name VARCHAR(160) NOT NULL,
  partner_type TEXT NOT NULL CHECK (partner_type IN ('merchant', 'affiliate_network', 'booking_provider', 'service_provider')),
  approval_status TEXT NOT NULL DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'paused', 'rejected', 'closed')),
  permitted_countries CHAR(2)[] NOT NULL DEFAULT '{}',
  integration_type TEXT NOT NULL CHECK (integration_type IN ('approved_link', 'api', 'feed', 'direct_agreement')),
  terms_reference TEXT,
  attribution_window_days SMALLINT CHECK (attribution_window_days IS NULL OR attribution_window_days BETWEEN 0 AND 365),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS partner_offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id UUID NOT NULL REFERENCES partners(id) ON DELETE RESTRICT,
  title VARCHAR(180) NOT NULL,
  category_slug VARCHAR(80),
  destination_url TEXT NOT NULL,
  permitted_countries CHAR(2)[] NOT NULL DEFAULT '{}',
  currency CHAR(3),
  price_minor BIGINT CHECK (price_minor IS NULL OR price_minor >= 0),
  price_checked_at TIMESTAMPTZ,
  disclosure_text VARCHAR(500) NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'paused', 'expired', 'removed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((price_minor IS NULL AND currency IS NULL) OR (price_minor IS NOT NULL AND currency IS NOT NULL))
);

CREATE INDEX IF NOT EXISTS partner_offers_active_country_idx
  ON partner_offers (partner_id, status);

CREATE TABLE IF NOT EXISTS referral_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id UUID NOT NULL REFERENCES partners(id) ON DELETE RESTRICT,
  offer_id UUID NOT NULL REFERENCES partner_offers(id) ON DELETE RESTRICT,
  event_type TEXT NOT NULL CHECK (event_type IN ('impression', 'click', 'conversion_callback', 'reversal')),
  country_code CHAR(2),
  disclosure_version VARCHAR(40),
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (event_type <> 'conversion_callback' OR disclosure_version IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS referral_events_partner_time_idx
  ON referral_events (partner_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS referral_events_offer_time_idx
  ON referral_events (offer_id, occurred_at DESC);

CREATE TABLE IF NOT EXISTS commission_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id UUID NOT NULL REFERENCES partners(id) ON DELETE RESTRICT,
  offer_id UUID REFERENCES partner_offers(id) ON DELETE SET NULL,
  external_transaction_ref VARCHAR(200) NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'reversed', 'payable', 'paid', 'rejected')),
  amount_minor BIGINT NOT NULL CHECK (amount_minor >= 0),
  currency CHAR(3) NOT NULL,
  commission_rule_version VARCHAR(40),
  partner_confirmed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (partner_id, external_transaction_ref)
);

CREATE INDEX IF NOT EXISTS commission_events_partner_status_idx
  ON commission_events (partner_id, status, created_at DESC);

-- Raw payment credentials, bank details, and customer card data are intentionally not stored here.
-- Only authenticated partner callbacks or reviewed partner reports may update commission status.
-- Admin access and partner credentials must be implemented separately before production use.