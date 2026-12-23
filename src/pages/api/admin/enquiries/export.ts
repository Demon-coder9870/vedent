import type { NextApiRequest, NextApiResponse } from 'next';
import { requireAdmin } from '@/lib/blog/auth';
import { listEnquiries } from '@/lib/enquiries/store';

// Quote every cell, and defuse values that a spreadsheet would run as a formula.
const cell = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) ? `\t${v}` : v).replace(/"/g, '""')}"`;

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (!requireAdmin(req, res)) return;

  const type = req.query.type === 'contact' ? 'contact' : 'distributor';
  const all = listEnquiries().filter((e) => e.type === type);
  const labels = Array.from(new Set(all.flatMap((e) => e.fields.map(([k]) => k))));
  const rows = [
    ['Date', ...labels],
    ...all.map((e) => {
      const values = new Map(e.fields);
      return [e.createdAt, ...labels.map((l) => values.get(l) || '')];
    }),
  ];

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="vedvet-${type === 'contact' ? 'messages' : 'applications'}-${new Date().toISOString().slice(0, 10)}.csv"`);
  // The byte order mark makes Excel read the file as UTF-8.
  return res.status(200).send('\uFEFF' + rows.map((r) => r.map(cell).join(',')).join('\r\n'));
}
