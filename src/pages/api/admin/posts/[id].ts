import type { NextApiRequest, NextApiResponse } from 'next';
import { requireAdmin } from '@/lib/blog/auth';
import { deletePost, getPostById, updatePost, ValidationError } from '@/lib/blog/store';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const id = typeof req.query.id === 'string' ? req.query.id : '';
  if (!/^[a-f0-9]{16}$/.test(id)) return res.status(404).json({ error: 'Not found' });

  if (req.method === 'GET') {
    if (!requireAdmin(req, res)) return;
    const post = getPostById(id);
    return post ? res.status(200).json({ post }) : res.status(404).json({ error: 'Not found' });
  }
  if (req.method === 'PUT') {
    if (!requireAdmin(req, res, { mutating: true })) return;
    try {
      const post = updatePost(id, req.body || {});
      return post ? res.status(200).json({ post }) : res.status(404).json({ error: 'Not found' });
    } catch (e) {
      if (e instanceof ValidationError) return res.status(400).json({ error: e.message });
      console.error('[blog] update failed', e);
      return res.status(500).json({ error: 'Could not save the post.' });
    }
  }
  if (req.method === 'DELETE') {
    if (!requireAdmin(req, res, { mutating: true })) return;
    return deletePost(id) ? res.status(200).json({ ok: true }) : res.status(404).json({ error: 'Not found' });
  }
  res.setHeader('Allow', 'GET, PUT, DELETE');
  return res.status(405).json({ error: 'Method not allowed' });
}
