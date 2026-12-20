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
const userToken = 'regular-user-token';
const adminToken = 'admin-user-token';
const tokenHash = (token) => createHash('sha256').update(token).digest('hex');

registerBusinessRoutes(app, {
  async query(sql, values) {
    capturedSql = sql;
    capturedValues = values;
    if (sql.includes('FROM user_sessions')) {
      if (values[0] === tokenHash(userToken)) return { rows: [{ user_id: 'user-1', role: 'user' }] };
      if (values[0] === tokenHash(adminToken)) return { rows: [{ user_id: 'admin-1', role: 'admin' }] };
      return { rows: [] };
    }
    if (sql.includes('INSERT INTO businesses')) {
      createdValues = values;
      return { rows: [{ ...sample[0], status: 'pending_review' }] };
    }
    if (sql.includes('FROM businesses WHERE status = \'pending_review\'')) {
      return { rows: sample };
    }
    if (sql.includes('WITH changed AS')) {
      return { rows: values[0] === 'published' ? [{ id: values[1], name: sample[0].name, status: 'published' }] : [{ id: values[1], name: sample[0].name, status: 'rejected' }] };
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
  assert.match(capturedSql, /name ILIKE \\$4/);
  assert.ok(!capturedSql.includes('Karachi'));
  assert.deepEqual(capturedValues, ['services', 'PK', 'Karachi', '%solar%', 10, 0]);

  const noSession = await app.inject({ method: 'POST', url: '/api/v1/businesses', payload: { name: 'My Business' } });
  assert.equal(noSession.statusCode, 401);

  const created = await app.inject({
    method: 'POST', url: '/api/v1/businesses',
    headers: { cookie: `univo_session=${userToken}` },
    payload: { name: 'My Solar Shop', description: 'Solar repairs', category: 'solar', country: 'pk', city: 'Karachi' },
  });
  assert.equal(created.statusCode, 201);
  assert.equal(created.json().data.business.status, 'pending_review');
  assert.deepEqual(createdValues, ['user-1', 'My Solar Shop', 'Solar repairs', 'solar', 'PK', 'Karachi']);

  const pendingWithoutAuth = await app.inject({ method: 'GET', url: '/api/v1/admin/businesses/pending' });
  assert.equal(pendingWithoutAuth.statusCode, 401);
  const pendingAsUser = await app.inject({
    method: 'GET', url: '/api/v1/admin/businesses/pending',
    headers: { cookie: `univo_session=${userToken}` },
  });
  assert.equal(pendingAsUser.statusCode, 403);
  const pendingAsAdmin = await app.inject({
    method: 'GET', url: '/api/v1/admin/businesses/pending',
    headers: { cookie: `univo_session=${adminToken}` },
  });
  assert.equal(pendingAsAdmin.statusCode, 200);
  assert.equal(pendingAsAdmin.json().data.items.length, 1);

  const approved = await app.inject({
    method: 'POST', url: '/api/v1/admin/businesses/123e4567-e89b-42d3-a456-426614174000/review',
    headers: { cookie: `univo_session=${adminToken}` },
    payload: { decision: 'approve' },
  });
  assert.equal(approved.statusCode, 200);
  assert.equal(approved.json().data.business.status, 'published');
  assert.match(capturedSql, /business_reviews/);

  const rejectedWithoutReason = await app.inject({
    method: 'POST', url: '/api/v1/admin/businesses/123e4567-e89b-42d3-a456-426614174000/review',
    headers: { cookie: `univo_session=${adminToken}` },
    payload: { decision: 'reject' },
  });
  assert.equal(rejectedWithoutReason.statusCode, 400);

  const invalidName = await app.inject({
    method: 'POST', url: '/api/v1/businesses',
    headers: { cookie: `univo_session=${userToken}` }, payload: { name: 'x' },
  });
  assert.equal(invalidName.statusCode, 400);

  const invalidCountry = await app.inject({ method: 'GET', url: '/api/v1/businesses?country=Pakistan' });
  assert.equal(invalidCountry.statusCode, 400);
  const longQuery = await app.inject({ method: 'GET', url: `/api/v1/businesses?q=${'x'.repeat(121)}` });
  assert.equal(longQuery.statusCode, 400);

  const noDatabase = Fastify();
  registerBusinessRoutes(noDatabase, null);
  assert.equal((await noDatabase.inject({ method: 'GET', url: '/api/v1/businesses' })).statusCode, 503);
  assert.equal((await noDatabase.inject({ method: 'POST', url: '/api/v1/businesses', payload: { name: 'Shop' } })).statusCode, 503);
  assert.equal((await noDatabase.inject({ method: 'GET', url: '/api/v1/admin/businesses/pending' })).statusCode, 503);
  await noDatabase.close();

  console.log('UNIVO business discovery and moderation tests passed.');
} finally {
  await app.close();
}
