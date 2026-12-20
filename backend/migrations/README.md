# Database migrations

The SQL files in this folder define the initial PostgreSQL schema.

## Initial migration

`001_initial_schema.sql` creates the first tables for accounts, public profiles, businesses, listings, orders and order history.

## Important

- This migration has **not** been applied to a live database.
- Review it and take a backup before applying to any database containing data.
- Apply migrations using a controlled migration process; do not execute SQL from an untrusted request.
- Authentication, password hashing, ownership checks, privacy filters and API routes must be implemented before exposing these tables to users.
- Store only password hashes created by a maintained password-hashing library. Never store plain-text passwords.
