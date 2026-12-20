import type { FastifyInstance } from 'fastify';

type DiscoveryQuery = {
  query: (sql: string, values: unknown[]) => Promise<{ rows: any[] }>;
};

type DiscoveryFilters = {
  q?: string;
  type?: string;
  category?: string;
  country?: string;
  city?: string;
  limit?: string;
  offset?: string;
};

const supportedTypes = new Set(['product', 'service', 'business', 'people']);

export function registerDiscoveryRoutes(app: FastifyInstance, database: DiscoveryQuery | null): void {
  app.get<{ Querystring: DiscoveryFilters }>('/api/v1/discover', async (request, reply) => {
    if (!database) {
      return reply.code(503).send({
        error: { code: 'DATABASE_NOT_READY', message: 'Global discovery is temporarily unavailable.' },
      });
    }

    const { q, type, category, country, city } = request.query;
    const normalizedQuery = q?.trim();
    const normalizedType = type?.trim().toLowerCase();
    const normalizedCategory = category?.trim().toLowerCase();
    const normalizedCountry = country?.trim().toUpperCase();
    const normalizedCity = city?.trim();
    const limit = request.query.limit === undefined ? 20 : Number(request.query.limit);
    const offset = request.query.offset === undefined ? 0 : Number(request.query.offset);

    if (
      (normalizedQuery !== undefined && (normalizedQuery.length < 1 || normalizedQuery.length > 120)) ||
      (normalizedType && !supportedTypes.has(normalizedType)) ||
      (normalizedCategory && !/^[a-z0-9-]{1,80}$/.test(normalizedCategory)) ||
      (normalizedCountry && !/^[A-Z]{2}$/.test(normalizedCountry)) ||
      (normalizedCity && (normalizedCity.length > 100 || /[<>]/.test(normalizedCity))) ||
      !Number.isInteger(limit) || limit < 1 || limit > 50 ||
      !Number.isInteger(offset) || offset < 0 || offset > 10000
    ) {
      return reply.code(400).send({
        error: { code: 'VALIDATION_ERROR', message: 'One or more discovery filters are invalid.' },
      });
    }

    const conditions: string[] = [];
    const values: unknown[] = [];
    const addFilter = (column: string, value: string | undefined) => {
      if (value) {
        values.push(value);
        conditions.push(`${column} = $${values.length}`);
      }
    };

    addFilter('kind', normalizedType);
    addFilter('category_slug', normalizedCategory);
    addFilter('country_code', normalizedCountry);
    addFilter('city', normalizedCity);

    if (normalizedQuery) {
      values.push(`%${normalizedQuery}%`);
      const parameter = values.length;
      conditions.push(`(title ILIKE $${parameter} OR COALESCE(description, '') ILIKE $${parameter} OR COALESCE(category_slug, '') ILIKE $${parameter} OR COALESCE(city, '') ILIKE $${parameter})`);
    }

    values.push(limit + 1);
    const limitParameter = values.length;
    values.push(offset);
    const offsetParameter = values.length;
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const sql = `
      WITH public_items AS (
        SELECT id, listing_type AS kind, title, description, category_slug,
               country_code, city, price_minor, currency, created_at
        FROM listings
        WHERE status = 'published'
        UNION ALL
        SELECT id, 'business'::text AS kind, name AS title, description,
               category_slug, country_code, city, NULL::bigint AS price_minor,
               NULL::char(3) AS currency, created_at
        FROM businesses
        WHERE status = 'published'
        UNION ALL
        SELECT p.user_id AS id, 'people'::text AS kind,
               p.display_name AS title, p.bio AS description,
               NULL::varchar(80) AS category_slug, p.country_code, p.city,
               NULL::bigint AS price_minor, NULL::char(3) AS currency,
               p.created_at
        FROM profiles p
        JOIN users u ON u.id = p.user_id
        WHERE p.visibility = 'public' AND u.status = 'active'
          AND p.display_name IS NOT NULL AND btrim(p.display_name) <> ''
      )
      SELECT id, kind, title, description, category_slug, country_code, city,
             price_minor, currency, created_at
      FROM public_items
      ${where}
      ORDER BY created_at DESC, id DESC
      LIMIT $${limitParameter} OFFSET $${offsetParameter}
    `;

    const result = await database.query(sql, values);
    reply.header('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
    return reply.send({
      data: {
        items: result.rows.slice(0, limit),
        pagination: { limit, offset, has_more: result.rows.length > limit },
      },
    });
  });
}
