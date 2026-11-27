import type { NextApiRequest, NextApiResponse } from 'next';
import { readImage } from '@/lib/blog/store';

// Serves uploaded blog images from the storage folder (public, read-only).
export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).end();
  }
  const file = typeof req.query.file === 'string' ? req.query.file : '';
  const img = readImage(file);
  if (!img) return res.status(404).end();
  res.setHeader('Content-Type', img.type);
  res.setHeader('Content-Length', img.data.length);
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  return res.status(200).send(img.data);
}
