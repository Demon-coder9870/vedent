import type { NextApiRequest, NextApiResponse } from 'next';
import {
  clearFailures,
  clientIp,
  createSessionCookie,
  isAuthConfigured,
  isLocked,
  isSameOrigin,
  recordFailure,
  verifyCredentials,
} from '@/lib/blog/auth';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (!isSameOrigin(req)) return res.status(403).json({ error: 'Forbidden' });
  if (!isAuthConfigured()) {
    return res.status(500).json({ error: 'Admin login is not configured on the server.' });
  }

  const ip = clientIp(req);
  const lockedMinutes = isLocked(ip);
  if (lockedMinutes) {
    return res.status(429).json({ error: `Too many attempts. Try again in ${lockedMinutes} minute(s).` });
  }

  const { email, password } = (req.body || {}) as { email?: unknown; password?: unknown };
  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  if (!verifyCredentials(email, password)) {
    recordFailure(ip);
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  clearFailures(ip);
  res.setHeader('Set-Cookie', createSessionCookie(email));
  return res.status(200).json({ ok: true });
}
