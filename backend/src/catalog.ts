import type { FastifyInstance } from 'fastify';

export const catalogCategories = [
  { slug: 'shopping', name: 'Shopping', description: 'Products, shops and marketplaces', kinds: ['product', 'business'] },
  { slug: 'food', name: 'Food & dining', description: 'Restaurants, cafés and food businesses', kinds: ['business', 'service'] },
  { slug: 'services', name: 'Local services', description: 'Skilled people and professional services', kinds: ['service', 'business'] },
  { slug: 'vehicles', name: 'Vehicles', description: 'Cars, motorcycles and vehicle services', kinds: ['product', 'service'] },
  { slug: 'property', name: 'Property', description: 'Homes, rentals and commercial spaces', kinds: ['product', 'service'] },
  { slug: 'jobs', name: 'Jobs & opportunities', description: 'Work, hiring and collaboration opportunities', kinds: ['opportunity'] },
  { slug: 'learning', name: 'Learning', description: 'Courses, tutoring and skill development', kinds: ['service', 'opportunity'] },
  { slug: 'community', name: 'Community', description: 'People, groups and shared interests', kinds: ['people', 'opportunity'] },
] as const;

const allowedKinds = new Set(['product', 'service', 'business', 'people', 'opportunity']);

export function registerCatalogRoutes(app: FastifyInstance): void {
  app.get<{ Querystring: { kind?: string } }>('/api/v1/categories', async (request, reply) => {
    const kind = request.query.kind?.trim().toLowerCase();

    if (kind && !allowedKinds.has(kind)) {
      return reply.code(400).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'The kind filter is not supported.',
          allowed_values: [...allowedKinds],
        },
      });
    }

    const items = kind
      ? catalogCategories.filter((category) => category.kinds.includes(kind as never))
      : catalogCategories;

    reply.header('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
    return reply.send({
      data: {
        items,
        count: items.length,
      },
    });
  });
}
