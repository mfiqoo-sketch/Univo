import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

const result = spawnSync(process.execPath, ['scripts/migrate.mjs'], {
  cwd: process.cwd(),
  encoding: 'utf8',
  env: { ...process.env, DATABASE_URL: '' },
});

assert.notEqual(result.status, 0, 'migration runner must refuse to run without DATABASE_URL');
assert.match(result.stderr + result.stdout, /DATABASE_URL is required/);
console.log('Migration runner safety check passed: missing DATABASE_URL is rejected.');
