import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

export const CONFIG_DIR = process.env.ORBITAL_CONFIG_DIR || path.join(os.homedir(), '.better-auth');
export const TOKEN_FILE = path.join(CONFIG_DIR, 'token.json');

export async function getStoredToken() {
  try {
    const token = JSON.parse(await fs.readFile(TOKEN_FILE, 'utf8'));
    return typeof token?.access_token === 'string' && token.access_token.trim() ? token : null;
  } catch {
    return null;
  }
}

export async function storeToken(token) {
  let temporaryFile;
  try {
    if (typeof token?.access_token !== 'string' || !token.access_token.trim()) return false;
    const lifetime = Number(token.expires_in);
    const expiresAt = Number.isFinite(lifetime) && lifetime > 0
      ? new Date(Date.now() + lifetime * 1000).toISOString() : null;
    const data = {
      access_token: token.access_token,
      refresh_token: token.refresh_token,
      token_type: token.token_type || 'Bearer',
      scope: token.scope,
      expires_at: expiresAt,
      created_at: new Date().toISOString(),
    };
    await fs.mkdir(CONFIG_DIR, { recursive: true, mode: 0o700 });
    temporaryFile = path.join(CONFIG_DIR, `.token-${randomUUID()}.tmp`);
    await fs.writeFile(temporaryFile, JSON.stringify(data, null, 2), { mode: 0o600, flag: 'wx' });
    await fs.rename(temporaryFile, TOKEN_FILE);
    return true;
  } catch {
    console.error('Failed to store authentication token.');
    return false;
  } finally {
    if (temporaryFile) await fs.unlink(temporaryFile).catch(() => {});
  }
}

export async function clearStoredToken() {
  try {
    await fs.unlink(TOKEN_FILE);
    return true;
  } catch (error) {
    return error.code === 'ENOENT';
  }
}

export async function isTokenExpired() {
  const token = await getStoredToken();
  const expiresAt = Date.parse(token?.expires_at);
  return !Number.isFinite(expiresAt) || expiresAt - Date.now() < 5 * 60 * 1000;
}

export async function requireAuth() {
  const token = await getStoredToken();
  if (!token || await isTokenExpired()) {
    console.error("No valid session. Run 'orbital login' first.");
    process.exit(1);
  }
  return token;
}
