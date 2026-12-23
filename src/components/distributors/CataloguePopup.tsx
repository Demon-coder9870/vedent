import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import styles from '@/styles/Distributors.module.css';

/** Shown right after a distributor application is received. Offers the catalogue when one has been uploaded. */
export default function CataloguePopup({ hasCatalogue, onClose }: { hasCatalogue: boolean; onClose: () => void }) {
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    boxRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return (
    <div className={styles.popupOverlay}>
      <div ref={boxRef} className={styles.popup} role="dialog" aria-modal="true" aria-labelledby="catalogue-title" tabIndex={-1}>
        <button type="button" className={styles.popupClose} onClick={onClose} aria-label="Close">
          <i className="bi bi-x-lg" />
        </button>
        <span className={styles.popupIcon} aria-hidden="true">
          <i className="bi bi-check-lg" />
        </span>
        <h2 id="catalogue-title">Application received</h2>
        {hasCatalogue ? (
          <>
            <p>Thank you for your interest in partnering with VEDVET. Download our product catalogue while our export team reviews your application.</p>
            <a href="/api/catalogue" download className={`btn-primary ${styles.popupButton}`}>
              Download Catalogue <i className="bi bi-download" />
            </a>
          </>
        ) : (
          <>
            <p>Thank you for your interest in partnering with VEDVET. Explore our products while our export team reviews your application.</p>
            <Link href="/products" className={`btn-primary ${styles.popupButton}`}>
              Explore Our Products <i className="bi bi-arrow-right" />
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
