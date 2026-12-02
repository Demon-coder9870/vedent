// Server-only admin authentication: credentials come from environment variables,
// sessions are HMAC-signed HttpOnly cookies. No database required.
//   ADMIN_EMAIL            e.g. admin@vedvet.com
//   ADMIN_PASSWORD_HASH    "scrypt:<saltHex>:<hashHex>"  (generate: node scripts/hash-password.js "<password>")
//   ADMIN_SESSION_SECRET   long random string
import crypto from 'crypto';
import type { IncomingMessage, ServerResponse } from 'http';
import type { NextApiRequest, NextApiResponse } from 'next';

const COOKIE = 'vv_admin';
const SESSION_HOURS = 8;

function secret(): string | null {
  const s = process.env.ADMIN_SESSION_SECRET;
  return s && s.length >= 32 ? s : null;
}

export function isAuthConfigured(): boolean {
  return Boolean(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD_HASH && secret());
}

function safeEqual(a: Buffer, b: Buffer): boolean {
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function verifyCredentials(email: string, password: string): boolean {
  const expectedEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const stored = process.env.ADMIN_PASSWORD_HASH || '';
  const [scheme, saltHex, hashHex] = stored.split(':');
  if (!expectedEmail || scheme !== 'scrypt' || !saltHex || !hashHex) return false;
  const expectedHash = Buffer.from(hashHex, 'hex');
  const actualHash = crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), expectedHash.length);
  const emailOk = safeEqual(
    crypto.createHash('sha256').update(email.trim().toLowerCase()).digest(),
    crypto.createHash('sha256').update(expectedEmail).digest()
  );
  const passOk = safeEqual(actualHash, expectedHash);
  return emailOk && passOk;
}

function sign(payload: string, key: string): string {
  return crypto.createHmac('sha256', key).update(payload).digest('base64url');
}

export function createSessionCookie(email: string): string {
  const key = secret();
  if (!key) throw new Error('ADMIN_SESSION_SECRET missing');
  const payload = Buffer.from(
    JSON.stringify({ e: email.toLowerCase(), x: Date.now() + SESSION_HOURS * 3600 * 1000 })
  ).toString('base64url');
  const value = `${payload}.${sign(payload, key)}`;
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_HOURS * 3600}${secure}`;
}

export function clearSessionCookie(): string {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure}`;
}

function readCookie(req: IncomingMessage, name: string): string | null {
  const header = req.headers.cookie || '';
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return v.join('=');
  }
  return null;
}

export function getSessionEmail(req: IncomingMessage): string | null {
  const key = secret();
  const raw = readCookie(req, COOKIE);
  if (!key || !raw) return null;
  const [payload, sig] = raw.split('.');
  if (!payload || !sig) return null;
  if (!safeEqual(Buffer.from(sig), Buffer.from(sign(payload, key)))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (typeof data.x !== 'number' || data.x < Date.now()) return null;
    if (data.e !== (process.env.ADMIN_EMAIL || '').trim().toLowerCase()) return null;
    return data.e;
  } catch {
    return null;
  }
}

// Reject cross-site requests on state-changing endpoints.
// The live site runs behind a reverse proxy (nginx), which can pass the app an internal Host
// (e.g. 127.0.0.1:3000), so the site's own public hosts are always accepted as well.
const SITE_HOSTS = ['www.vedvet.com', 'vedvet.com'];

export function isSameOrigin(req: IncomingMessage): boolean {
  const origin = req.headers.origin;
  if (!origin) return true; // same-origin fetches from older browsers may omit it; SameSite=Strict still applies
  let originHost: string;
  try {
    originHost = new URL(origin).host.toLowerCase();
  } catch {
    return false;
  }
  const fwd = req.headers['x-forwarded-host'];
  const forwardedHost = (Array.isArray(fwd) ? fwd[0] : fwd)?.split(',')[0].trim();
  const allowed = [req.headers.host, forwardedHost, ...SITE_HOSTS]
    .filter((h): h is string => Boolean(h))
    .map((h) => h.toLowerCase());
  return allowed.includes(originHost);
}

// Simple in-memory brute-force protection for the login endpoint.
const attempts = new Map<string, { count: number; until: number }>();
const MAX_ATTEMPTS = 5;
const LOCK_MS = 15 * 60 * 1000;

export function clientIp(req: IncomingMessage): string {
  const fwd = req.headers['x-forwarded-for'];
  const first = Array.isArray(fwd) ? fwd[0] : fwd?.split(',')[0];
  return (first || req.socket.remoteAddress || 'unknown').trim();
}

export function isLocked(ip: string): number {
  const a = attempts.get(ip);
  if (a && a.until > Date.now()) return Math.ceil((a.until - Date.now()) / 60000);
  return 0;
}

export function recordFailure(ip: string) {
  const a = attempts.get(ip) || { count: 0, until: 0 };
  a.count += 1;
  if (a.count >= MAX_ATTEMPTS) {
    a.until = Date.now() + LOCK_MS;
    a.count = 0;
  }
  attempts.set(ip, a);
}

export function clearFailures(ip: string) {
  attempts.delete(ip);
}

// Guard for admin API routes. Returns true if the request may proceed.
export function requireAdmin(req: NextApiRequest, res: NextApiResponse, opts: { mutating?: boolean } = {}): boolean {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  if (opts.mutating && !isSameOrigin(req)) {
    res.status(403).json({ error: 'Forbidden' });
    return false;
  }
  if (!getSessionEmail(req)) {
    res.status(401).json({ error: 'Not logged in' });
    return false;
  }
  return true;
}

// Guard for admin pages (getServerSideProps).
export function adminPageHeaders(res: ServerResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
}
