import { readFile } from 'node:fs/promises';

const migrations = [
  'backend/migrations/001_initial_schema.sql',
  'backend/migrations/002_user_sessions.sql',
  'backend/migrations/003_partner_referrals.sql',
  'backend/migrations/004_business_moderation.sql',
];

const required = [
  ['001_initial_schema.sql', ['CREATE TABLE IF NOT EXISTS users', 'CREATE TABLE IF NOT EXISTS businesses', 'CREATE TABLE IF NOT EXISTS listings']],
  ['002_user_sessions.sql', ['CREATE TABLE IF NOT EXISTS user_sessions', 'token_hash CHAR(64)', 'revoked_at TIMESTAMPTZ']],
  ['003_partner_referrals.sql', ['CREATE TABLE IF NOT EXISTS partners', 'CREATE TABLE IF NOT EXISTS partner_offers', 'CREATE TABLE IF NOT EXISTS referral_events', 'CREATE TABLE IF NOT EXISTS commission_events', 'UNIQUE (partner_id, external_transaction_ref)', 'amount_minor BIGINT NOT NULL CHECK (amount_minor >= 0)']],
  ['004_business_moderation.sql', ["ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'user'", "CHECK (role IN ('user', 'admin'))", "CHECK (status IN ('draft', 'pending_review', 'published', 'rejected', 'suspended', 'closed'))", 'CREATE TABLE IF NOT EXISTS business_reviews', "CHECK (decision IN ('approve', 'reject'))"]],
];

let failed = false;
const contents = new Map();

for (const file of migrations) {
  try {
    contents.set(file.split('/').at(-1), await readFile(file, 'utf8'));
  } catch {
    console.error(`Missing migration: ${file}`);
    failed = true;
  }
}

for (const [file, fragments] of required) {
  const sql = contents.get(file);
  if (!sql) continue;
  for (const fragment of fragments) {
    if (!sql.includes(fragment)) {
      console.error(`Migration check failed: ${file} is missing "${fragment}"`);
      failed = true;
    }
  }
}

const referral = contents.get('003_partner_referrals.sql') ?? '';
for (const forbidden of ['card_number', 'cvv', 'private_key', 'secret_key']) {
  if (referral.toLowerCase().includes(forbidden)) {
    console.error(`Referral schema must not store sensitive payment credentials: ${forbidden}`);
    failed = true;
  }
}

const moderation = contents.get('004_business_moderation.sql') ?? '';
if (/role\\s+TEXT[^;]*DEFAULT\\s+'admin'/i.test(moderation)) {
  console.error('Migration must never grant admin role by default.');
  failed = true;
}

if (failed) {
  console.error('UNIVO migration checks failed.');
  process.exit(1);
}

console.log('UNIVO database migration checks passed.');
