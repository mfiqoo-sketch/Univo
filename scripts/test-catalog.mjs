import assert from 'node:assert/strict';
import Fastify from 'fastify';
import { registerCatalogRoutes } from '../backend/dist/catalog.js';

const app = Fastify();
registerCatalogRoutes(app);

try {
  const all = await app.inject({ method: 'GET', url: '/api/v1/categories' });
  assert.equal(all.statusCode, 200);
  const allBody = all.json();
  assert.equal(allBody.data.count, 8);
  assert.ok(allBody.data.items.some((item) => item.slug === 'services'));
  assert.match(all.headers['cache-control'], /max-age=300/);

  const products = await app.inject({ method: 'GET', url: '/api/v1/categories?kind=product' });
  assert.equal(products.statusCode, 200);
  assert.ok(products.json().data.items.length > 0);
  assert.ok(products.json().data.items.every((item) => item.kinds.includes('product')));

  const invalid = await app.inject({ method: 'GET', url: '/api/v1/categories?kind=unknown' });
  assert.equal(invalid.statusCode, 400);
  assert.equal(invalid.json().error.code, 'VALIDATION_ERROR');

  console.log('UNIVO catalog API tests passed.');
} finally {
  await app.close();
}
