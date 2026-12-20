# Database migrations

Apply these PostgreSQL migrations in numeric order, after reviewing the target environment and taking a verified backup:

1. `001_initial_schema.sql` — accounts, profiles, businesses, listings and order foundations.
2. `002_user_sessions.sql` — hashed login sessions.
3. `003_partner_referrals.sql` — referral tracking foundation.
4. `004_business_moderation.sql` — explicit user/admin roles and business review audit history.

## Business moderation

Migration 004 adds the `admin` role, a `rejected` business status and a review history table. New accounts always receive the `user` role. Public registration must never assign admin privileges.

After verifying the identity of the intended administrator through a trusted, private process, grant the role with a direct database operation, for example:

```sql
UPDATE users SET role = 'admin' WHERE email = 'verified-admin@example.com';
```

Replace the example address with the verified account address. Do not run this example unchanged and do not expose role changes through a public API.

The moderation API is:
- `GET /api/v1/admin/businesses/pending` — list up to 100 pending submissions.
- `POST /api/v1/admin/businesses/{businessId}/review` — approve with `{"decision":"approve"}`, or reject with `{"decision":"reject","reason":"..." }`.

Both routes require a valid session for an active account with the `admin` role. Every decision is recorded in `business_reviews`. Only approved profiles become publicly searchable.

## Important

- These migrations have not been applied to a live database.
- Apply them using a controlled migration process, never from an untrusted request.
- Keep database credentials private and take a backup before schema changes.
- Authentication still requires contact verification and a secure account activation process before public launch.
