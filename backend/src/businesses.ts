import { createHash } from 'node:crypto';
import type { FastifyInstance } from 'fastify';

type BusinessRow = {
  id: string;
  name: string;
  description: string | null;
  category_slug: string | null;
  country_code: string | null;
  city: string | null;
  created_at: Date | string;
};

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

function readSessionCookie(cookieHeader: string | undefined): string | undefined {
  if (!cookieHeader) return undefined;
  for (const part of cookieHeader.split(';')) {
    const [key, ...value] = part.trim().split('=');
    if (key === 'univo_session') return decodeURIComponent(value.join('='));
  }
  return undefined;
}

export function registerBusinessRoutes(app: FastifyInstance, database: BusinessQuery | null): void {
  app.post<{ Body: CreateBusinessBody }>('/api/v1/businesses', async (request, reply) => {
    if (!database) {
      return reply.code(503).send({ error: { code: 'DATABASE_NOT_READY', message: 'Business profiles are temporarily unavailable.' } });
    }

    const token = readSessionCookie(request.headers.cookie);
    if (!token || token.length > 256) {
      return reply.code(401).send({ error: { code: 'AUTH_REQUIRED', message: 'Sign in with an active account to create a business profile.' } });
    }

    const tokenHash = createHash('sha256').update(token).digest('hex');
    const session = await database.query(
      `SELECT s.user_id
       FROM user_sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = $1 AND s.revoked_at IS NULL
         AND s.expires_at > now() AND u.status = 'active'
       LIMIT 1`,
      [tokenHash],
    );
    const ownerId = session.rows[0]?.user_id as string | undefined;
    if (!ownerId) {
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
      [ownerId, name, description || null, category || null, country || null, city || null],
    );
    reply.header('Cache-Control', 'no-store');
    return reply.code(201).send({ data: { business: created.rows[0] } });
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
