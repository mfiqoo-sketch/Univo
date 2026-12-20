-- UNIVO initial relational schema
-- Apply with a PostgreSQL migration runner after reviewing the target database.
-- No credentials or personal data belong in this file.

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT,
  phone_e164 TEXT,
  password_hash TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'active', 'suspended', 'closed')),
  preferred_language TEXT NOT NULL DEFAULT 'en',
  preferred_currency CHAR(3) NOT NULL DEFAULT 'USD',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (email IS NOT NULL OR phone_e164 IS NOT NULL)
);

CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_unique
  ON users (lower(email)) WHERE email IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS users_phone_unique
  ON users (phone_e164) WHERE phone_e164 IS NOT NULL;

CREATE TABLE IF NOT EXISTS profiles (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  display_name VARCHAR(80),
  bio VARCHAR(500),
  country_code CHAR(2),
  city VARCHAR(100),
  avatar_object_key TEXT,
  visibility TEXT NOT NULL DEFAULT 'public'
    CHECK (visibility IN ('public', 'members', 'private')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS businesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  name VARCHAR(160) NOT NULL,
  description VARCHAR(2000),
  category_slug VARCHAR(80),
  country_code CHAR(2),
  city VARCHAR(100),
  public_address VARCHAR(300),
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'pending_review', 'published', 'suspended', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS businesses_discovery_idx
  ON businesses (country_code, city, category_slug, status);

CREATE TABLE IF NOT EXISTS listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  business_id UUID REFERENCES businesses(id) ON DELETE SET NULL,
  title VARCHAR(180) NOT NULL,
  description VARCHAR(5000),
  listing_type TEXT NOT NULL CHECK (listing_type IN ('product', 'service')),
  category_slug VARCHAR(80),
  price_minor BIGINT CHECK (price_minor IS NULL OR price_minor >= 0),
  currency CHAR(3),
  country_code CHAR(2),
  city VARCHAR(100),
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'pending_review', 'published', 'rejected', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((price_minor IS NULL AND currency IS NULL) OR
         (price_minor IS NOT NULL AND currency IS NOT NULL))
);

CREATE INDEX IF NOT EXISTS listings_public_discovery_idx
  ON listings (country_code, city, category_slug, created_at DESC)
  WHERE status = 'published';

CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  seller_user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN (
      'draft', 'awaiting_customer_confirmation', 'awaiting_merchant_confirmation',
      'payment_pending', 'paid', 'preparing', 'dispatched', 'in_transit',
      'delivered', 'completed', 'cancelled', 'refund_pending', 'refunded', 'disputed'
    )),
  currency CHAR(3) NOT NULL,
  subtotal_minor BIGINT NOT NULL CHECK (subtotal_minor >= 0),
  fee_minor BIGINT NOT NULL DEFAULT 0 CHECK (fee_minor >= 0),
  total_minor BIGINT NOT NULL CHECK (total_minor >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (total_minor = subtotal_minor + fee_minor)
);

CREATE INDEX IF NOT EXISTS orders_buyer_created_idx
  ON orders (buyer_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS orders_seller_created_idx
  ON orders (seller_user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS order_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  actor_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  from_status TEXT,
  to_status TEXT NOT NULL,
  reason VARCHAR(500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS order_events_order_created_idx
  ON order_events (order_id, created_at);
