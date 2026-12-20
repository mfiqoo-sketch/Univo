import { createHash } from 'node:crypto';
import type { FastifyInstance } from 'fastify';

type BusinessQuery = {
  query: (sql: string, values: unknown[]) => Promise<{ rows: any[] }>;
};

type BusinessFilters = {
  q?: string;
  category?: string;
  country?: string;
  city?: string;
  limit?: string;
  offset?: string;
};

type CreateBusinessBody = {
  name?: string;
  description?: string;
  category?: string;
  country?: string;
  city?: string;
};

type ReviewBody = {
  decision?: 'approve' | 'reject';
  reason?: string;
};

function readSessionCookie(cookieHeader: string | undefined): string | undefined {
  if (!cookieHeader) return undefined;
  for (const part of cookieHeader.split(';')) {
    const [key, ...value] = part.trim().split('=');
    if (key === 'univo_session') return decodeURIComponent(value.join('='));
  }
  return undefined;
}

async function getSession(database: BusinessQuery, cookieHeader: string | undefined) {
  const token = readSessionCookie(cookieHeader);
  if (!token || token.length > 256) return null;
  const tokenHash = createHash('sha256').update(token).digest('hex');
  const result = await database.query(
    `SELECT s.user_id, u.role
     FROM user_sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.revoked_at IS NULL
       AND s.expires_at > now() AND u.status = 'active'
     LIMIT 1`,
    [tokenHash],
  );
  return result.rows[0] ?? null;
}

export function registerBusinessRoutes(app: FastifyInstance, database: BusinessQuery | null): void {
  app.post<{ Body: CreateBusinessBody }>('/api/v1/businesses', async (request, reply) => {
    if (!database) {
      return reply.code(503).send({ error: { code: 'DATABASE_NOT_READY', message: 'Business profiles are temporarily unavailable.' } });
    }

    const session = await getSession(database, request.headers.cookie);
    if (!session) {
      return reply.code(401).send({ error: { code: 'AUTH_REQUIRED', message: 'Sign in with an active account to create a business profile.' } });
    }

    const name = typeof request.body?.name === 'string' ? request.body.name.trim() : '';
    const description = typeof request.body?.description === 'string' ? request.body.description.trim() : '';
    const category = typeof request.body?.category === 'string' ? request.body.category.trim().toLowerCase() : '';
    const country = typeof request.body?.country === 'string' ? request.body.country.trim().toUpperCase() : '';
    const city = typeof request.body?.city === 'string' ? request.body.city.trim() : '';

    if (
      name.length < 2 || name.length > 160 ||
      description.length > 2000 ||
      (category && !/^[a-z0-9-]{1,80}$/.test(category)) ||
      (country && !/^[A-Z]{2}$/.test(country)) ||
      city.length > 100 || /[<>]/.test(city)
    ) {
      return reply.code(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Provide a valid business name and supported profile details.' } });
    }

    const created = await database.query(
      `INSERT INTO businesses (owner_user_id, name, description, category_slug, country_code, city, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'pending_review')
       RETURNING id, name, description, category_slug, country_code, city, status, created_at`,
      [session.user_id, name, description || null, category || null, country || null, city || null],
    );
    reply.header('Cache-Control', 'no-store');
    return reply.code(201).send({ data: { business: created.rows[0] } });
  });

  app.get('/api/v1/admin/businesses/pending', async (request, reply) => {
    if (!database) {
      return reply.code(503).send({ error: { code: 'DATABASE_NOT_READY', message: 'Business moderation is temporarily unavailable.' } });
    }
    const session = await getSession(database, request.headers.cookie);
    if (!session) {
      return reply.code(401).send({ error: { code: 'AUTH_REQUIRED', message: 'Sign in is required.' } });
    }
    if (session.role !== 'admin') {
      return reply.code(403).send({ error: { code: 'ADMIN_REQUIRED', message: 'Administrator permission is required.' } });
    }
    const result = await database.query(
      `SELECT id, name, description, category_slug, country_code, city, created_at
       FROM businesses WHERE status = 'pending_review'
       ORDER BY created_at ASC, id ASC LIMIT 100`,
      [],
    );
    reply.header('Cache-Control', 'no-store');
    return reply.send({ data: { items: result.rows } });
  });

  app.post<{ Params: { businessId: string }; Body: ReviewBody }>('/api/v1/admin/businesses/:businessId/review', async (request, reply) => {
    if (!database) {
      return reply.code(503).send({ error: { code: 'DATABASE_NOT_READY', message: 'Business moderation is temporarily unavailable.' } });
    }
    const session = await getSession(database, request.headers.cookie);
    if (!session) {
      return reply.code(401).send({ error: { code: 'AUTH_REQUIRED', message: 'Sign in is required.' } });
    }
    if (session.role !== 'admin') {
      return reply.code(403).send({ error: { code: 'ADMIN_REQUIRED', message: 'Administrator permission is required.' } });
    }

    const { businessId } = request.params;
    const decision = request.body?.decision;
    const reason = typeof request.body?.reason === 'string' ? request.body.reason.trim() : '';
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(businessId) ||
        (decision !== 'approve' && decision !== 'reject') || reason.length > 500 ||
        (decision === 'reject' && reason.length < 3)) {
      return reply.code(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Provide a valid business ID, decision and rejection reason.' } });
    }

    const nextStatus = decision === 'approve' ? 'published' : 'rejected';
    const reviewed = await database.query(
      `WITH changed AS (
         UPDATE businesses
         SET status = $1, updated_at = now()
         WHERE id = $2 AND status = 'pending_review'
         RETURNING id, name, status
       ), audit AS (
         INSERT INTO business_reviews (business_id, reviewer_user_id, decision, reason)
         SELECT id, $3, $4, NULLIF($5, '') FROM changed
         RETURNING business_id
       )
       SELECT changed.id, changed.name, changed.status
       FROM changed JOIN audit ON audit.business_id = changed.id`,
      [nextStatus, businessId, session.user_id, decision, reason],
    );
    if (!reviewed.rows[0]) {
      return reply.code(404).send({ error: { code: 'BUSINESS_NOT_PENDING', message: 'Business profile was not found or is no longer awaiting review.' } });
    }
    reply.header('Cache-Control', 'no-store');
    return reply.send({ data: { business: reviewed.rows[0] } });
  });

  app.get<{ Querystring: BusinessFilters }>('/api/v1/businesses', async (request, reply) => {
    if (!database) {
      return reply.code(503).send({
        error: {
          code: 'DATABASE_NOT_READY',
          message: 'Public business profiles are temporarily unavailable.',
        },
      });
    }

    const { q, category, country, city } = request.query;
    const normalizedQuery = q?.trim();
    const normalizedCategory = category?.trim().toLowerCase();
    const normalizedCountry = country?.trim().toUpperCase();
    const normalizedCity = city?.trim();
    const limit = request.query.limit === undefined ? 20 : Number(request.query.limit);
    const offset = request.query.offset === undefined ? 0 : Number(request.query.offset);

    if (
      (normalizedQuery !== undefined && (normalizedQuery.length < 1 || normalizedQuery.length > 120)) ||
      (normalizedCategory && !/^[a-z0-9-]{1,80}$/.test(normalizedCategory)) ||
      (normalizedCountry && !/^[A-Z]{2}$/.test(normalizedCountry)) ||
      (normalizedCity && (normalizedCity.length > 100 || /[<>]/.test(normalizedCity))) ||
      !Number.isInteger(limit) || limit < 1 || limit > 50 ||
      !Number.isInteger(offset) || offset < 0 || offset > 10000
    ) {
      return reply.code(400).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'One or more business filters are invalid.',
        },
      });
    }

    const conditions = ["status = 'published'"];
    const values: unknown[] = [];
    const addFilter = (column: string, value: string | undefined) => {
      if (value !== undefined && value !== '') {
        values.push(value);
        conditions.push(`${column} = $${values.length}`);
      }
    };

    addFilter('category_slug', normalizedCategory);
    addFilter('country_code', normalizedCountry);
    addFilter('city', normalizedCity);

    if (normalizedQuery) {
      values.push(`%${normalizedQuery}%`);
      const searchParameter = values.length;
      conditions.push(
        `(name ILIKE $${searchParameter} OR COALESCE(description, '') ILIKE $${searchParameter} OR COALESCE(category_slug, '') ILIKE $${searchParameter} OR COALESCE(city, '') ILIKE $${searchParameter})`,
      );
    }

    values.push(limit);
    const limitParameter = values.length;
    values.push(offset);
    const offsetParameter = values.length;

    const sql = `
      SELECT id, name, description, category_slug, country_code, city,
             created_at
      FROM businesses
      WHERE ${conditions.join(' AND ')}
      ORDER BY created_at DESC, id DESC
      LIMIT $${limitParameter} OFFSET $${offsetParameter}
    `;

    const result = await database.query(sql, values);
    reply.header('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
    return reply.send({
      data: {
        items: result.rows,
        pagination: { limit, offset, has_more: result.rows.length === limit },
      },
    });
  });
}
