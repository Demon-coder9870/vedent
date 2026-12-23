import fs from 'fs';
import type { NextApiRequest, NextApiResponse } from 'next';
import { CATALOGUE_FILE, catalogueInfo } from '@/lib/enquiries/store';

export const config = { api: { responseLimit: false } };

// Download of the product catalogue uploaded in the admin panel.
export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).end();
  }
  const info = catalogueInfo();
  if (!info) return res.status(404).send('The catalogue is not available yet.');

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Length', info.size);
  res.setHeader('Content-Disposition', 'attachment; filename="VEDVET-Catalogue.pdf"');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(CATALOGUE_FILE)
    .on('error', () => res.destroy())
    .pipe(res);
}
