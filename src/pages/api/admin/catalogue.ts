import type { NextApiRequest, NextApiResponse } from 'next';
import { requireAdmin } from '@/lib/blog/auth';
import { catalogueInfo, MAX_CATALOGUE_BYTES, saveCatalogue } from '@/lib/enquiries/store';

// The PDF is sent as the raw request body.
export const config = { api: { bodyParser: false } };

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (!requireAdmin(req, res, { mutating: true })) return;

  try {
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      // Keep reading (but stop storing) so the browser receives the error message.
      if (size <= MAX_CATALOGUE_BYTES) chunks.push(chunk as Buffer);
    }
    if (size > MAX_CATALOGUE_BYTES) return res.status(413).json({ error: 'The PDF must be under 30 MB.' });
    const buf = Buffer.concat(chunks);
    if (buf.subarray(0, 5).toString('ascii') !== '%PDF-') return res.status(400).json({ error: 'Please upload a PDF file.' });
    saveCatalogue(buf);
    return res.status(200).json({ catalogue: catalogueInfo() });
  } catch (e) {
    console.error('[catalogue] upload failed', e);
    return res.status(500).json({ error: 'Upload failed.' });
  }
}
