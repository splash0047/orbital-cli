import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'orbital-token-test-'));
process.env.ORBITAL_CONFIG_DIR = directory;
const tokens = await import('../src/lib/token.js');
test.after(() => fs.rm(directory, { recursive: true, force: true }));

test('stores credentials atomically with metadata and restrictive permissions', async () => {
  assert.equal(await tokens.storeToken({ access_token: 'test-only', expires_in: 3600 }), true);
  const stored = await tokens.getStoredToken();
  assert.equal(stored.access_token, 'test-only');
  assert.equal(stored.token_type, 'Bearer');
  assert.equal(await tokens.isTokenExpired(), false);
  assert.deepEqual(await fs.readdir(directory), ['token.json']);
  if (process.platform !== 'win32') {
    assert.equal((await fs.stat(tokens.TOKEN_FILE)).mode & 0o777, 0o600);
  }
});

test('invalid new credentials preserve the previous session', async () => {
  await tokens.storeToken({ access_token: 'previous', expires_in: 3600 });
  assert.equal(await tokens.storeToken({}), false);
  assert.equal((await tokens.getStoredToken()).access_token, 'previous');
});

test('missing, invalid, expired and near-expiry dates fail closed', async () => {
  for (const expires_at of [null, 'invalid', new Date(0).toISOString(), new Date(Date.now() + 60000).toISOString()]) {
    await fs.writeFile(tokens.TOKEN_FILE, JSON.stringify({ access_token: 'test-only', expires_at }));
    assert.equal(await tokens.isTokenExpired(), true);
  }
  await fs.writeFile(tokens.TOKEN_FILE, '{broken');
  assert.equal(await tokens.getStoredToken(), null);
  assert.equal(await tokens.isTokenExpired(), true);
  assert.equal(await tokens.clearStoredToken(), true);
  assert.equal(await tokens.clearStoredToken(), true);
  assert.equal(await tokens.getStoredToken(), null);
});
