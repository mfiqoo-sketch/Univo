import type { FastifyInstance } from 'fastify';

type BusinessRow = {
  id: string;
  name: string;
  description: string | null;
  category_slug: string | null;
  country_code: string | null;
  city: string | null;
  public_address: string | null;
  created_at: Date | string;
};

type BusinessQuery = {
  query: (sql: string, values: unknown[]) => Promise<{ rows: BusinessRow[] }>;
};

type BusinessFilters = {
  q?: string;
  category?: string;
  country?: string;
  city?: string;
  limit?: string;
  offset?: string;
};

export function registerBusinessRoutes(app: FastifyInstance, database: BusinessQuery | null): void {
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
             public_address, created_at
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
