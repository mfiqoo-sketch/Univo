-- UNIVO business moderation and explicit admin roles.
-- Apply after migrations 001 and 002.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'user';

ALTER TABLE users
  DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users
  ADD CONSTRAINT users_role_check CHECK (role IN ('user', 'admin'));

ALTER TABLE businesses
  DROP CONSTRAINT IF EXISTS businesses_status_check;
ALTER TABLE businesses
  ADD CONSTRAINT businesses_status_check
  CHECK (status IN ('draft', 'pending_review', 'published', 'rejected', 'suspended', 'closed'));

CREATE TABLE IF NOT EXISTS business_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  reviewer_user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  decision TEXT NOT NULL CHECK (decision IN ('approve', 'reject')),
  reason VARCHAR(500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS business_reviews_business_created_idx
  ON business_reviews (business_id, created_at DESC);

-- Grant administrator access only by a deliberate, reviewed database operation.
-- Never make a public registration form assign the admin role.
