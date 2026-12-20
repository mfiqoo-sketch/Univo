import assert from 'node:assert/strict';
import Fastify from 'fastify';
import { registerBusinessRoutes } from '../backend/dist/businesses.js';

const app = Fastify();
let capturedSql = '';
let capturedValues = [];
const sample = [{
  id: 'business-1',
  name: 'Karachi Solar Services',
  description: 'Solar installation and maintenance',
  category_slug: 'services',
  country_code: 'PK',
  city: 'Karachi',
  created_at: '2026-12-20T00:00:00.000Z',
}];

registerBusinessRoutes(app, {
  async query(sql, values) {
    capturedSql = sql;
    capturedValues = values;
    return { rows: sample };
  },
});

try {
  const response = await app.inject({
    method: 'GET',
    url: '/api/v1/businesses?q=solar&category=services&country=pk&city=Karachi&limit=10',
  });
  assert.equal(response.statusCode, 200);
  assert.equal(response.json().data.items[0].name, 'Karachi Solar Services');
  assert.ok(!Object.hasOwn(response.json().data.items[0], 'public_address'));
  assert.match(capturedSql, /status = 'published'/);
  assert.match(capturedSql, /name ILIKE \$4/);
  assert.ok(!capturedSql.includes('Karachi'));
  assert.deepEqual(capturedValues, ['services', 'PK', 'Karachi', '%solar%', 10, 0]);

  const invalidCountry = await app.inject({ method: 'GET', url: '/api/v1/businesses?country=Pakistan' });
  assert.equal(invalidCountry.statusCode, 400);

  const longQuery = await app.inject({
    method: 'GET',
    url: `/api/v1/businesses?q=${'x'.repeat(121)}`,
  });
  assert.equal(longQuery.statusCode, 400);

  const noDatabase = Fastify();
  registerBusinessRoutes(noDatabase, null);
  const unavailable = await noDatabase.inject({ method: 'GET', url: '/api/v1/businesses' });
  assert.equal(unavailable.statusCode, 503);
  await noDatabase.close();

  console.log('UNIVO businesses API tests passed.');
} finally {
  await app.close();
}
