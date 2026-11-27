import type { NextApiRequest, NextApiResponse } from 'next';
import { requireAdmin } from '@/lib/blog/auth';
import { saveImage, ValidationError } from '@/lib/blog/store';

export const config = {
  api: { bodyParser: { sizeLimit: '8mb' } },
};

// Body: { dataUrl: "data:image/png;base64,...." }
export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (!requireAdmin(req, res, { mutating: true })) return;

  const dataUrl = (req.body || {}).dataUrl;
  const m = typeof dataUrl === 'string' ? /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl) : null;
  if (!m) return res.status(400).json({ error: 'Please upload a PNG, JPG or WEBP image.' });

  try {
    const url = saveImage(Buffer.from(m[2], 'base64'));
    return res.status(200).json({ url });
  } catch (e) {
    if (e instanceof ValidationError) return res.status(400).json({ error: e.message });
    console.error('[blog] upload failed', e);
    return res.status(500).json({ error: 'Upload failed.' });
  }
}
