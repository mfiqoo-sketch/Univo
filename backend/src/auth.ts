import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { pool } from './db.js';
import { config } from './config.js';

const scrypt = promisify(scryptCallback);
const KEY_LENGTH = 64;
const PASSWORD_MIN_LENGTH = 12;

type AccountInput = {
  email?: string;
  phone?: string;
  password: string;
};

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const derived = (await scrypt(password, salt, KEY_LENGTH)) as Buffer;
  return `scrypt:${salt.toString('hex')}:${derived.toString('hex')}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algorithm, saltHex, hashHex] = stored.split(':');
  if (algorithm !== 'scrypt' || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = (await scrypt(password, Buffer.from(saltHex, 'hex'), expected.length)) as Buffer;
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

function setSessionCookie(reply: FastifyReply, token: string, expires: Date): void {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  const maxAge = Math.max(0, Math.floor((expires.getTime() - Date.now()) / 1000));
  reply.header(
    'Set-Cookie',
    `${config.SESSION_COOKIE_NAME}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${secure}`,
  );
}

function clearSessionCookie(reply: FastifyReply): void {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  reply.header(
    'Set-Cookie',
    `${config.SESSION_COOKIE_NAME}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure}`,
  );
}

function readCookie(request: FastifyRequest, name: string): string | undefined {
  const header = request.headers.cookie;
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const [key, ...value] = part.trim().split('=');
    if (key === name) return decodeURIComponent(value.join('='));
  }
  return undefined;
}

export function registerAuthRoutes(app: import('fastify').FastifyInstance): void {
  app.post<{ Body: AccountInput }>('/api/v1/auth/register', async (request, reply) => {
    if (!config.AUTH_ENABLED || !pool) {
      return reply.code(503).send({ error: { code: 'AUTH_NOT_READY', message: 'Account registration is not enabled yet.' } });
    }

    const email = request.body.email?.trim().toLowerCase();
    const phone = request.body.phone?.trim();
    const password = request.body.password;

    if ((!email && !phone) || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) ||
        (phone && !/^\+[1-9]\d{7,14}$/.test(phone)) ||
        typeof password !== 'string' || password.length < PASSWORD_MIN_LENGTH || password.length > 128) {
      return reply.code(400).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Provide a valid email or E.164 phone number and a password of at least 12 characters.',
        },
      });
    }

    const passwordHash = await hashPassword(password);
    try {
      await pool.query(
        'INSERT INTO users (email, phone_e164, password_hash, status) VALUES ($1, $2, $3, $4)',
        [email ?? null, phone ?? null, passwordHash, 'pending'],
      );
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
        // Avoid confirming whether an email address or phone number is registered.
        return reply.code(202).send({ message: 'If the details can be registered, the next verification step will be provided.' });
      }
      throw error;
    }

    return reply.code(202).send({
      message: 'Account request received. Account activation requires contact verification, which is not available yet.',
    });
  });

  app.post<{ Body: { email?: string; phone?: string; password: string } }>('/api/v1/auth/login', async (request, reply) => {
    if (!config.AUTH_ENABLED || !pool) {
      return reply.code(503).send({ error: { code: 'AUTH_NOT_READY', message: 'Login is not enabled yet.' } });
    }

    const email = request.body.email?.trim().toLowerCase();
    const phone = request.body.phone?.trim();
    const password = request.body.password;
    if ((!email && !phone) || typeof password !== 'string' || password.length > 128) {
      return reply.code(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Valid login details are required.' } });
    }

    const result = await pool.query(
      'SELECT id, password_hash, status FROM users WHERE ($1::text IS NOT NULL AND lower(email) = $1) OR ($2::text IS NOT NULL AND phone_e164 = $2) LIMIT 1',
      [email ?? null, phone ?? null],
    );
    const user = result.rows[0] as { id: string; password_hash: string | null; status: string } | undefined;
    const valid = user?.password_hash ? await verifyPassword(password, user.password_hash) : false;

    if (!valid || user?.status !== 'active') {
      return reply.code(401).send({ error: { code: 'INVALID_CREDENTIALS', message: 'Login details are invalid or the account is not active.' } });
    }

    const token = randomBytes(32).toString('base64url');
    const expires = new Date(Date.now() + config.SESSION_TTL_DAYS * 86400000);
    await pool.query(
      'INSERT INTO user_sessions (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
      [user.id, hashToken(token), expires],
    );
    setSessionCookie(reply, token, expires);
    return reply.send({ data: { user_id: user.id, expires_at: expires.toISOString() } });
  });

  app.post('/api/v1/auth/logout', async (request, reply) => {
    if (pool) {
      const token = readCookie(request, config.SESSION_COOKIE_NAME);
      if (token) {
        await pool.query(
          'UPDATE user_sessions SET revoked_at = now() WHERE token_hash = $1 AND revoked_at IS NULL',
          [hashToken(token)],
        );
      }
    }
    clearSessionCookie(reply);
    return reply.send({ message: 'Signed out.' });
  });
}
