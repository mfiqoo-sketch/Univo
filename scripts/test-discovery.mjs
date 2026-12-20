import assert from 'node:assert/strict';
import Fastify from 'fastify';
import { registerDiscoveryRoutes } from '../backend/dist/discovery.js';

const app = Fastify();
let capturedSql = '';
let capturedValues = [];
const rows = [{
  id: 'item-1', kind: 'product', title: 'Solar inverter',
  description: 'Hybrid inverter', category_slug: 'solar',
  country_code: 'PK', city: 'Karachi', price_minor: '2500000',
  currency: 'PKR', created_at: '2026-12-20T00:00:00.000Z',
}];

registerDiscoveryRoutes(app, {
  async query(sql, values) {
    capturedSql = sql;
    capturedValues = values;
    return { rows };
  },
});

try {
  const response = await app.inject({
    method: 'GET',
    url: '/api/v1/discover?q=solar&type=product&category=solar&country=pk&city=Karachi&limit=10&offset=0',
  });
  assert.equal(response.statusCode, 200);
  assert.equal(response.json().data.items[0].kind, 'product');
  assert.match(capturedSql, /FROM listings/);
  assert.match(capturedSql, /FROM businesses/);
  assert.match(capturedSql, /status = 'published'/);
  assert.match(capturedSql, /title ILIKE \$5/);
  assert.ok(!capturedSql.includes('Karachi'));
  assert.deepEqual(capturedValues, ['product', 'solar', 'PK', 'Karachi', '%solar%', 11, 0]);
  assert.equal(response.json().data.pagination.has_more, false);

  const businessFilter = await app.inject({ method: 'GET', url: '/api/v1/discover?type=business' });
  assert.equal(businessFilter.statusCode, 200);
  assert.deepEqual(capturedValues, ['business', 21, 0]);

  const nextPage = await app.inject({ method: 'GET', url: '/api/v1/discover?limit=10&offset=20' });
  assert.equal(nextPage.statusCode, 200);
  assert.deepEqual(capturedValues, [11, 20]);
  assert.equal(nextPage.json().data.pagination.offset, 20);

  const invalidType = await app.inject({ method: 'GET', url: '/api/v1/discover?type=person' });
  assert.equal(invalidType.statusCode, 400);
  const invalidCountry = await app.inject({ method: 'GET', url: '/api/v1/discover?country=Pakistan' });
  assert.equal(invalidCountry.statusCode, 400);
  const invalidLimit = await app.inject({ method: 'GET', url: '/api/v1/discover?limit=51' });
  assert.equal(invalidLimit.statusCode, 400);
  const injection = await app.inject({ method: 'GET', url: '/api/v1/discover?q=%27%20OR%201%3D1' });
  assert.equal(injection.statusCode, 200);
  assert.ok(!capturedSql.includes("' OR 1=1"));

  const noDatabase = Fastify();
  registerDiscoveryRoutes(noDatabase, null);
  const unavailable = await noDatabase.inject({ method: 'GET', url: '/api/v1/discover' });
  assert.equal(unavailable.statusCode, 503);
  await noDatabase.close();

  console.log('UNIVO unified discovery API tests passed.');
} finally {
  await app.close();
}
