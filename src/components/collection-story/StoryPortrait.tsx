'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { submitEnquiry, type SubmitState } from '@/lib/submit';

type Props = {
  locale: string;
  /** The featured piece, cut out, standing on the dark ground like a portrait. */
  piece: { name: string; slug: string; image: string | null };
  statement: string;
  signature: { name: string; role: string };
  aside: string;
  card: { image: string | null; title: string };
  links: { label: string; href: string }[];
  collection: string;
  labels: {
    name: string;
    email: string;
    phone: string;
    send: string;
    sending: string;
    sent: string;
    error: string;
    consent: string;
    required: string;
  };
};

/**
 * A dark room with the featured piece standing in it like a portrait: the
 * collection's words at left, a note at right. The room stays while the page
 * moves on, and a white card with a short request form rises over it.
 */
export default function StoryPortrait({ locale, piece, statement, signature, aside, card, links, collection, labels }: Props) {
  const root = useRef<HTMLElement>(null);
  const [state, setState] = useState<SubmitState>('idle');
  const [missing, setMissing] = useState(false);

  // --p: 0 while the room fills the screen, 1 once the card covers it.
  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const run = Math.max(1, r.height - window.innerHeight);
      el.style.setProperty('--p', Math.min(1, Math.max(0, -r.top / run)).toFixed(3));
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    return () => {
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
      cancelAnimationFrame(frame);
    };
  }, []);

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.checkValidity()) {
      setMissing(true);
      form.querySelector<HTMLElement>(':invalid')?.focus();
      return;
    }
    setMissing(false);
    setState('sending');
    const f = new FormData(form);
    const ok = await submitEnquiry({
      type: 'project',
      name: f.get('name'),
      email: f.get('email'),
      phone: f.get('phone'),
      website: f.get('website'),
      locale,
      product: { name: piece.name, slug: piece.slug },
      message: `${collection}`,
      pageUrl: window.location.href,
    });
    setState(ok ? 'sent' : 'error');
  };

  return (
    <section ref={root} className="cs-portrait" aria-label={signature.name}>
      <div className="cs-portrait__stage">
        <span className="cs-portrait__glow" aria-hidden="true" />
        {piece.image && (
          <span className="cs-portrait__piece">
            <Image src={piece.image} alt={piece.name} fill sizes="(min-width: 760px) 44vw, 90vw" />
          </span>
        )}
        <div className="cs-portrait__words">
          {statement && <p className="cs-portrait__statement">{statement}</p>}
          <p className="cs-portrait__name">{signature.name}</p>
          <p className="cs-portrait__role">{signature.role}</p>
        </div>
        {aside && <p className="cs-portrait__aside">{aside}</p>}
        <span className="cs-portrait__rule" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      </div>

      <div className="cs-portrait__over">
        <ul className="cs-portrait__links">
          {links.map((l) => (
            <li key={l.href}>
              {l.href.startsWith('/') ? <Link href={l.href}>{l.label}</Link> : <a href={l.href} rel="noopener" target={l.href.startsWith('http') ? '_blank' : undefined}>{l.label}</a>}
            </li>
          ))}
        </ul>
        <div className="cs-card">
          <span className="cs-card__img">{card.image && <Image src={card.image} alt="" fill sizes="(min-width: 760px) 20vw, 90vw" />}</span>
          <div className="cs-card__body">
            <p className="cs-card__title">{card.title}</p>
            {state === 'sent' ? (
              <p className="cs-card__done" role="status">
                {labels.sent}
              </p>
            ) : (
              <form className="cs-form" noValidate onSubmit={onSubmit}>
                <label>
                  <span className="visually-hidden">{labels.name}</span>
                  <input name="name" autoComplete="name" required placeholder={labels.name} />
                </label>
                <label>
                  <span className="visually-hidden">{labels.email}</span>
                  <input name="email" type="email" autoComplete="email" inputMode="email" required placeholder={labels.email} />
                </label>
                <label>
                  <span className="visually-hidden">{labels.phone}</span>
                  <input name="phone" type="tel" autoComplete="tel" placeholder={labels.phone} />
                </label>
                <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />
                <button type="submit" disabled={state === 'sending'}>
                  {state === 'sending' ? labels.sending : labels.send}
                </button>
                <label className="cs-form__consent">
                  <input type="checkbox" name="consent" required />
                  <span>{labels.consent}</span>
                </label>
                {(missing || state === 'error') && (
                  <p className="cs-form__error" role="alert">
                    {state === 'error' ? labels.error : labels.required}
                  </p>
                )}
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
