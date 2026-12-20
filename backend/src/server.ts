import Fastify from 'fastify';
import { config } from './config.js';
import { checkDatabase, closeDatabase, pool } from './db.js';
import { registerAuthRoutes } from './auth.js';
import { registerCatalogRoutes } from './catalog.js';
import { registerListingRoutes } from './listings.js';
import { registerBusinessRoutes } from './businesses.js';
import { registerDiscoveryRoutes } from './discovery.js';

const app = Fastify({
  logger: { level: config.LOG_LEVEL },
  trustProxy: false,
});

registerAuthRoutes(app);
registerCatalogRoutes(app);

const databasePool = pool;
const listingDatabase = databasePool
  ? {
      query: async (sql: string, values: unknown[]) =>
        databasePool.query(sql, values),
    }
  : null;

registerListingRoutes(app, listingDatabase);
registerBusinessRoutes(app, listingDatabase);
registerDiscoveryRoutes(app, listingDatabase);

app.get('/api/v1/health', async () => ({
  status: 'ok',
  service: 'univo-api',
  version: '0.1.0',
}));

app.get('/api/v1/ready', async (_request, reply) => {
  if (!config.DATABASE_URL) {
    return reply.code(503).send({
      status: 'not_ready',
      reason: 'DATABASE_URL is not configured',
    });
  }

  try {
    await checkDatabase();
    return { status: 'ready', database: 'connected' };
  } catch {
    return reply.code(503).send({
      status: 'not_ready',
      reason: 'Database connection check failed',
    });
  }
});

app.setNotFoundHandler(async (_request, reply) => {
  return reply.code(404).send({
    error: {
      code: 'NOT_FOUND',
      message: 'The requested API route was not found.',
    },
  });
});

app.addHook('onClose', async () => {
  await closeDatabase();
});

try {
  await app.listen({ host: config.HOST, port: config.PORT });
} catch (error) {
  app.log.error(error);
  await app.close();
  process.exitCode = 1;
}
