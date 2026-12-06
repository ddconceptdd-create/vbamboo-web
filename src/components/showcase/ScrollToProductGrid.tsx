'use client';

/** The sign at the foot of the showcase: a real link to the list, scrolled to smoothly. */
export default function ScrollToProductGrid({ target, label, hint }: { target: string; label: string; hint: string }) {
  return (
    <a
      href={`#${target}`}
      className="showcase__down"
      aria-label={label}
      onClick={(e) => {
        const el = document.getElementById(target);
        if (!el) return;
        e.preventDefault();
        el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
        el.focus({ preventScroll: true });
      }}
    >
      <span>{hint}</span>
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
        <path d="M12 4v15M6 13l6 6 6-6" />
      </svg>
    </a>
  );
}
