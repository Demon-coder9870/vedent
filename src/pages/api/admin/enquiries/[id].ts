import type { NextApiRequest, NextApiResponse } from 'next';
import { requireAdmin } from '@/lib/blog/auth';
import { deleteEnquiry } from '@/lib/enquiries/store';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'DELETE') {
    res.setHeader('Allow', 'DELETE');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (!requireAdmin(req, res, { mutating: true })) return;

  try {
    if (!deleteEnquiry(String(req.query.id))) return res.status(404).json({ error: 'Not found' });
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('[enquiries] delete failed', e);
    return res.status(500).json({ error: 'Delete failed.' });
  }
}
