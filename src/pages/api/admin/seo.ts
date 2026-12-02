import type { NextApiRequest, NextApiResponse } from 'next';
import { requireAdmin } from '@/lib/blog/auth';
import { isSeoPage, listSeoPages } from '@/lib/meta-tags/pages';
import { readSeoOverrides, saveSeoOverride } from '@/lib/meta-tags/store';

// Pages rendered on every request (no static HTML to refresh after a save).
const SERVER_RENDERED = ['/blog'];

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    if (!requireAdmin(req, res)) return;
    return res.status(200).json({ pages: listSeoPages(), overrides: readSeoOverrides() });
  }

  if (req.method === 'PUT') {
    if (!requireAdmin(req, res, { mutating: true })) return;
    const body = req.body || {};
    const pagePath = typeof body.path === 'string' ? body.path : '';
    if (!isSeoPage(pagePath)) return res.status(400).json({ error: 'Unknown page.' });

    let override;
    try {
      override = saveSeoOverride(pagePath, { title: body.title, description: body.description, keywords: body.keywords });
    } catch (e) {
      console.error('[seo] save failed', e);
      return res.status(500).json({ error: 'Could not save. Please try again.' });
    }

    // Rebuild just this page's static HTML so the change is live immediately.
    let live = true;
    if (!SERVER_RENDERED.includes(pagePath)) {
      try {
        await res.revalidate(pagePath);
      } catch (e) {
        live = false;
        console.error('[seo] revalidate failed for', pagePath, e);
      }
    }
    return res.status(200).json({ override, live });
  }

  res.setHeader('Allow', 'GET, PUT');
  return res.status(405).json({ error: 'Method not allowed' });
}
