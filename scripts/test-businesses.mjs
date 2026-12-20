import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import Fastify from 'fastify';
import { registerBusinessRoutes } from '../backend/dist/businesses.js';

const app = Fastify();
let capturedSql = '';
let capturedValues = [];
let createdValues = [];
const sample = [{
  id: 'business-1',
  name: 'Karachi Solar Services',
  description: 'Solar installation and maintenance',
  category_slug: 'services',
  country_code: 'PK',
  city: 'Karachi',
  created_at: '2026-12-20T00:00:00.000Z',
}];
const activeUser = 'user-123';
const sessionToken = 'test-session-token';
const sessionHash = createHash('sha256').update(sessionToken).digest('hex');

registerBusinessRoutes(app, {
  async query(sql, values) {
    capturedSql = sql;
    capturedValues = values;
    if (sql.includes('FROM user_sessions')) {
      return { rows: values[0] === sessionHash ? [{ user_id: activeUser }] : [] };
    }
    if (sql.includes('INSERT INTO businesses')) {
      createdValues = values;
      return { rows: [{ ...sample[0], status: 'pending_review' }] };
    }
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

  const noSession = await app.inject({
    method: 'POST',
    url: '/api/v1/businesses',
    payload: { name: 'My Business' },
  });
  assert.equal(noSession.statusCode, 401);

  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/businesses',
    headers: { cookie: `univo_session=${sessionToken}` },
    payload: { name: 'My Solar Shop', description: 'Solar repairs', category: 'solar', country: 'pk', city: 'Karachi' },
  });
  assert.equal(created.statusCode, 201);
  assert.equal(created.json().data.business.status, 'pending_review');
  assert.deepEqual(createdValues, [activeUser, 'My Solar Shop', 'Solar repairs', 'solar', 'PK', 'Karachi']);

  const invalidName = await app.inject({
    method: 'POST',
    url: '/api/v1/businesses',
    headers: { cookie: `univo_session=${sessionToken}` },
    payload: { name: 'x' },
  });
  assert.equal(invalidName.statusCode, 400);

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
  const unavailableCreate = await noDatabase.inject({ method: 'POST', url: '/api/v1/businesses', payload: { name: 'Shop' } });
  assert.equal(unavailableCreate.statusCode, 503);
  await noDatabase.close();

  console.log('UNIVO businesses API tests passed.');
} finally {
  await app.close();
}
