import type { FastifyInstance } from 'fastify';

type ListingRow = {
  id: string;
  title: string;
  description: string | null;
  listing_type: 'product' | 'service';
  category_slug: string | null;
  price_minor: string | number | null;
  currency: string | null;
  country_code: string | null;
  city: string | null;
  created_at: Date | string;
};

type ListingQuery = {
  query: (sql: string, values: unknown[]) => Promise<{ rows: ListingRow[] }>;
};

type ListingFilters = {
  q?: string;
  type?: string;
  category?: string;
  country?: string;
  city?: string;
  limit?: string;
  offset?: string;
};

const supportedTypes = new Set(['product', 'service']);

export function registerListingRoutes(app: FastifyInstance, database: ListingQuery | null): void {
  app.get<{ Querystring: ListingFilters }>('/api/v1/listings', async (request, reply) => {
    if (!database) {
      return reply.code(503).send({
        error: {
          code: 'DATABASE_NOT_READY',
          message: 'Public listings are temporarily unavailable.',
        },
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
        error: {
          code: 'VALIDATION_ERROR',
          message: 'One or more listing filters are invalid.',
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

    addFilter('listing_type', normalizedType);
    addFilter('category_slug', normalizedCategory);
    addFilter('country_code', normalizedCountry);
    addFilter('city', normalizedCity);

    if (normalizedQuery) {
      values.push(`%${normalizedQuery}%`);
      const searchParameter = values.length;
      conditions.push(
        `(title ILIKE $${searchParameter} OR COALESCE(description, '') ILIKE $${searchParameter} OR COALESCE(category_slug, '') ILIKE $${searchParameter} OR COALESCE(city, '') ILIKE $${searchParameter})`,
      );
    }

    values.push(limit);
    const limitParameter = values.length;
    values.push(offset);
    const offsetParameter = values.length;

    const sql = `
      SELECT id, title, description, listing_type, category_slug,
             price_minor, currency, country_code, city, created_at
      FROM listings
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
