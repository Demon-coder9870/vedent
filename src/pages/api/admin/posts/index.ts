import type { NextApiRequest, NextApiResponse } from 'next';
import { requireAdmin } from '@/lib/blog/auth';
import { createPost, listPosts, ValidationError } from '@/lib/blog/store';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    if (!requireAdmin(req, res)) return;
    return res.status(200).json({ posts: listPosts() });
  }
  if (req.method === 'POST') {
    if (!requireAdmin(req, res, { mutating: true })) return;
    try {
      const post = createPost(req.body || {});
      return res.status(201).json({ post });
    } catch (e) {
      if (e instanceof ValidationError) return res.status(400).json({ error: e.message });
      console.error('[blog] create failed', e);
      return res.status(500).json({ error: 'Could not save the post.' });
    }
  }
  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ error: 'Method not allowed' });
}
