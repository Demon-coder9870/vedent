// Server-only storage for website form submissions and the downloadable catalogue.
// Lives next to the blog data (BLOG_DATA_DIR, or <project>/storage/blog), so it survives deployments
// in the same way blog posts do. Never served publicly, except the catalogue PDF.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export type EnquiryType = 'distributor' | 'contact';

export interface Enquiry {
  id: string;
  type: EnquiryType;
  createdAt: string;
  name: string;
  email: string;
  /** Every submitted field as [label, value], in form order. */
  fields: [string, string][];
}

const DATA_DIR = process.env.BLOG_DATA_DIR
  ? path.resolve(process.env.BLOG_DATA_DIR)
  : path.join(process.cwd(), 'storage', 'blog');
const FILE = path.join(DATA_DIR, 'enquiries.json');
export const CATALOGUE_FILE = path.join(DATA_DIR, 'catalogue.pdf');
export const MAX_CATALOGUE_BYTES = 30 * 1024 * 1024;

/** Oldest first. A damaged file throws, so that it is never silently overwritten with an empty list. */
function readAll(): Enquiry[] {
  let raw: string;
  try {
    raw = fs.readFileSync(FILE, 'utf8');
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw e;
  }
  const data = JSON.parse(raw);
  if (!Array.isArray(data)) throw new Error('enquiries.json is not a list');
  return data;
}

function writeAtomic(file: string, data: string | Buffer) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, data);
  fs.renameSync(tmp, file);
}

export function listEnquiries(): Enquiry[] {
  return readAll().reverse();
}

export function addEnquiry(input: Omit<Enquiry, 'id' | 'createdAt'>): Enquiry {
  const enquiry: Enquiry = { id: crypto.randomBytes(8).toString('hex'), createdAt: new Date().toISOString(), ...input };
  writeAtomic(FILE, JSON.stringify([...readAll(), enquiry], null, 2));
  return enquiry;
}

export function deleteEnquiry(id: string): boolean {
  const all = readAll();
  const next = all.filter((e) => e.id !== id);
  if (next.length === all.length) return false;
  writeAtomic(FILE, JSON.stringify(next, null, 2));
  return true;
}

export function catalogueInfo(): { size: number; updatedAt: string } | null {
  try {
    const s = fs.statSync(CATALOGUE_FILE);
    return { size: s.size, updatedAt: s.mtime.toISOString() };
  } catch {
    return null;
  }
}

export function saveCatalogue(buf: Buffer) {
  writeAtomic(CATALOGUE_FILE, buf);
}
