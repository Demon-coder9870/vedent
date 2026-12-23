import type { NextApiRequest, NextApiResponse } from 'next';
import nodemailer from 'nodemailer';
import { addEnquiry, catalogueInfo } from '@/lib/enquiries/store';

// Distributor application form (/distributors). Saves the application for the admin panel
// (/admin/applications), and also emails it when SMTP is configured (SMTP_HOST, SMTP_PORT,
// SMTP_SECURE, SMTP_USER, SMTP_PASS, SMTP_FROM, SMTP_TO).

type Data = { success: boolean; message: string; catalogue?: boolean };

const rateLimitMap = new Map<string, number[]>();
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 5;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (rateLimitMap.get(ip) || []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= MAX_REQUESTS_PER_WINDOW) return true;
  recent.push(now);
  rateLimitMap.set(ip, recent);
  if (rateLimitMap.size > 1000) {
    rateLimitMap.forEach((times, key) => {
      const active = times.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
      if (active.length === 0) rateLimitMap.delete(key);
      else rateLimitMap.set(key, active);
    });
  }
  return false;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const oneLine = (v: string) => v.replace(/[\r\n]+/g, ' ');

const SECTORS = ['Poultry', 'Swine', 'Livestock', 'Aquaculture', 'Pets'];

export default async function handler(req: NextApiRequest, res: NextApiResponse<Data>) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, message: 'Method Not Allowed' });
  }

  const clientIp =
    (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown';
  if (isRateLimited(clientIp)) {
    return res.status(429).json({ success: false, message: 'Too many requests. Please wait a few minutes and try again.' });
  }

  const body = req.body || {};
  // Bot honeypot: a hidden field people never see. Auto-fill tools can fill it too, so such an
  // application is still saved (flagged, and not emailed) rather than thrown away.
  const suspect = Boolean(body.hp);

  const f = {
    name: oneLine(str(body.name, 100)),
    company: oneLine(str(body.company, 150)),
    country: oneLine(str(body.country, 80)),
    city: oneLine(str(body.city, 80)),
    email: oneLine(str(body.email, 150)),
    phone: oneLine(str(body.phone, 40)),
    businessType: oneLine(str(body.businessType, 80)),
    yearsInBusiness: oneLine(str(body.yearsInBusiness, 40)),
    registration: oneLine(str(body.registration, 80)),
    products: oneLine(str(body.products, 300)),
    message: str(body.message, 5000),
  };
  const sectors = Array.isArray(body.sectors)
    ? body.sectors.filter((s: unknown): s is string => typeof s === 'string' && SECTORS.includes(s))
    : [];

  if (!f.name || !f.company || !f.country || !f.email || !f.phone || !f.businessType || sectors.length === 0) {
    return res.status(400).json({ success: false, message: 'Please fill in all required fields.' });
  }
  if (body.consent !== true) {
    return res.status(400).json({ success: false, message: 'Please accept the consent checkbox.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) {
    return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
  }

  const rows: [string, string][] = [
    ['Full name', f.name],
    ['Company', f.company],
    ['Country', f.country],
    ['City', f.city || '—'],
    ['Business email', f.email],
    ['Phone / WhatsApp', f.phone],
    ['Type of business', f.businessType],
    ['Years in business', f.yearsInBusiness || '—'],
    ['Sectors served', sectors.join(', ')],
    ['Handles product registration', f.registration || '—'],
    ['Products of interest', f.products || '—'],
  ];

  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 640px; margin: 0 auto; border: 1px solid #ddd; border-radius: 8px; overflow: hidden;">
      <div style="background-color: #2a5386; padding: 20px; text-align: center;">
        <h2 style="color: #ffffff; margin: 0;">New Distributor Application</h2>
        <p style="color: #93c5fd; margin: 5px 0 0;">Via the VEDVET Distributors page</p>
      </div>
      <div style="padding: 30px;">
        <table style="width: 100%; border-collapse: collapse;">
          ${rows
            .map(
              ([k, v]) =>
                `<tr><td style="padding: 9px; border-bottom: 1px solid #eee; font-weight: bold; width: 200px; vertical-align: top;">${escapeHtml(k)}</td><td style="padding: 9px; border-bottom: 1px solid #eee;">${escapeHtml(v)}</td></tr>`
            )
            .join('')}
        </table>
        <h3 style="margin-top: 28px; font-size: 16px;">About their business and market</h3>
        <div style="background-color: #f9f9f9; padding: 15px; border-left: 4px solid #2a5386; border-radius: 4px;">
          <p style="margin: 0; white-space: pre-wrap;">${escapeHtml(f.message || '—')}</p>
        </div>
      </div>
    </div>`;

  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n') + `\n\nAbout their business and market:\n${f.message || '—'}`;

  let saved = false;
  try {
    addEnquiry({
      type: 'distributor',
      name: f.name,
      email: f.email,
      fields: [
        ...rows,
        ['About their business and market', f.message || '—'],
        ...(suspect ? [['Spam check', 'A hidden field was filled in. This may be a bot, or a browser auto-fill tool.'] as [string, string]] : []),
      ],
    });
    saved = true;
  } catch (error) {
    console.error('[distributor] saving failed', error);
  }

  const done = () => res.status(200).json({ success: true, message: 'Application received', catalogue: Boolean(catalogueInfo()) });
  const failed = () =>
    res.status(500).json({ success: false, message: 'Could not send your application. Please try again or email info@vedvet.com.' });
  // Email is an extra copy: a saved application counts as received even if no email goes out.
  if (suspect || !process.env.SMTP_HOST) return saved ? done() : failed();

  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });

    const subjectName = `${f.company} (${f.country})`.slice(0, 120);
    await transporter.sendMail({
      from: `"VEDVET Distributor Form" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
      to: process.env.SMTP_TO,
      replyTo: f.email,
      subject: `New Distributor Application: ${subjectName}`,
      text,
      html,
    });

    return done();
  } catch (error) {
    console.error('[distributor] email failed', error);
    return saved ? done() : failed();
  }
}
