import Link from 'next/link';
import { useRouter } from 'next/router';

/** Contact shortcut that stays on screen on phones and tablets. */
export default function FloatingContact() {
  const { pathname } = useRouter();

  // Not needed on the contact page itself or in the admin panel.
  if (pathname === '/contact' || pathname.startsWith('/admin')) return null;

  return (
    <Link href="/contact" className="floating-contact" aria-label="Contact us">
      <i className="bi bi-telephone-fill" aria-hidden="true" />
    </Link>
  );
}
