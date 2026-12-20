import assert from 'node:assert/strict';
import Fastify from 'fastify';
import { registerListingRoutes } from '../backend/dist/listings.js';

const app = Fastify();
let capturedSql = '';
let capturedValues = [];
const sample = [{
  id: 'listing-1',
  title: 'Solar inverter repair',
  description: 'Repair and maintenance service',
  listing_type: 'service',
  category_slug: 'services',
  price_minor: null,
  currency: null,
  country_code: 'PK',
  city: 'Karachi',
  created_at: '2026-12-20T00:00:00.000Z',
}];

registerListingRoutes(app, {
  async query(sql, values) {
    capturedSql = sql;
    capturedValues = values;
    return { rows: sample };
  },
});

try {
  const filtered = await app.inject({
    method: 'GET',
    url: '/api/v1/listings?q=solar%20repair&type=service&category=services&country=pk&city=Karachi&limit=10&offset=0',
  });
  assert.equal(filtered.statusCode, 200);
  assert.equal(filtered.json().data.items[0].id, 'listing-1');
  assert.match(capturedSql, /status = 'published'/);
  assert.match(capturedSql, /title ILIKE \$5/);
  assert.match(capturedSql, /COALESCE\(description, ''\) ILIKE \$5/);
  assert.match(capturedSql, /ORDER BY created_at DESC/);
  assert.ok(!capturedSql.includes('Karachi'));
  assert.deepEqual(capturedValues, ['service', 'services', 'PK', 'Karachi', '%solar repair%', 10, 0]);
  assert.equal(filtered.json().data.pagination.has_more, false);

  const invalid = await app.inject({ method: 'GET', url: '/api/v1/listings?country=Pakistan' });
  assert.equal(invalid.statusCode, 400);

  const longQuery = await app.inject({
    method: 'GET',
    url: `/api/v1/listings?q=${'a'.repeat(121)}`,
  });
  assert.equal(longQuery.statusCode, 400);

  const injection = await app.inject({
    method: 'GET',
    url: '/api/v1/listings?city=Karachi%27%20OR%201%3D1',
  });
  assert.equal(injection.statusCode, 200);
  assert.ok(!capturedSql.includes("Karachi' OR 1=1"));
  assert.equal(capturedValues[0], "Karachi' OR 1=1");

  const noDatabase = Fastify();
  registerListingRoutes(noDatabase, null);
  const unavailable = await noDatabase.inject({ method: 'GET', url: '/api/v1/listings' });
  assert.equal(unavailable.statusCode, 503);
  await noDatabase.close();

  console.log('UNIVO listings API tests passed.');
} finally {
  await app.close();
}
