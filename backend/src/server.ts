import Fastify from 'fastify';
import { config } from './config.js';

const app = Fastify({
  logger: { level: config.LOG_LEVEL },
  trustProxy: false,
});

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

  // Database connectivity is deliberately not reported as ready until
  // the PostgreSQL adapter and connection checks are added in the next stage.
  return reply.code(503).send({
    status: 'not_ready',
    reason: 'Database adapter is not implemented yet',
  });
});

app.setNotFoundHandler(async (_request, reply) => {
  return reply.code(404).send({
    error: {
      code: 'NOT_FOUND',
      message: 'The requested API route was not found.',
    },
  });
});

try {
  await app.listen({ host: config.HOST, port: config.PORT });
} catch (error) {
  app.log.error(error);
  process.exitCode = 1;
}
