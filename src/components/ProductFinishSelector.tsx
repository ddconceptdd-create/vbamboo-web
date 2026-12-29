'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { setSelection, useSelection } from '@/lib/selection';

export type Edition = {
  key: string;
  name: string;
  note: string;
  image: string;
  /** Full room view of this edition; fills the panel. */
  room: string | null;
  cutout: boolean;
  bg: string;
  dark: boolean;
};

type Props = {
  editions: Edition[];
  material: string;
  /** object-position of the room views in a narrow panel. */
  focus: string;
  /** Upholstery keys the quote form knows: choosing one here keeps it in the page address. */
  syncKeys: string[];
  /** Quote form address for this product; the chosen edition is added as its fabric. */
  quoteHref: string;
  labels: { eyebrow: string; title: string; lead: string; edition: string; choose: string; show: string };
};

/**
 * The product's versions section ("Phiên bản vật liệu"): the same piece in each of its
 * colours, side by side. The chosen edition travels to the quote request as its fabric.
 * Desktop: one panel open at a time (flex-grow 2.5 against 1, CSS-animated, so a
 * new click carries on from wherever the motion is). Phone: one 4:5 panel that
 * cross-fades, with swatches below and a sideways swipe.
 */
export default function ProductFinishSelector({ editions, material, focus, syncKeys, quoteHref, labels }: Props) {
  const sel = useSelection({ finish: null, fabric: null });
  const fromPicker = editions.find((e) => e.key === sel.fabric && syncKeys.includes(e.key))?.key;
  const [own, setOwn] = useState(editions[0]?.key);
  const active = fromPicker ?? own;
  const touch = useRef<number | null>(null);

  const choose = (key: string) => {
    setOwn(key);
    if (syncKeys.includes(key)) setSelection({ fabric: key });
  };
  const step = (dir: 1 | -1) => {
    const i = editions.findIndex((e) => e.key === active);
    choose(editions[(i + dir + editions.length) % editions.length].key);
  };

  return (
    <section id="versions" className="section finishes" aria-labelledby="finishes-h">
      <header className="container p-head finishes__head">
        <span className="eyebrow">{labels.eyebrow}</span>
        <h2 id="finishes-h" className="section-head__title">{labels.title}</h2>
        <p className="prose">{labels.lead}</p>
      </header>

      <div
        className="finishes__stage"
        style={{ '--n': editions.length, '--focus': focus } as React.CSSProperties}
        onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touch.current === null) return;
          const dx = e.changedTouches[0].clientX - touch.current;
          touch.current = null;
          if (Math.abs(dx) > 48) step(dx < 0 ? 1 : -1);
        }}
      >
        {editions.map((e) => {
          const on = e.key === active;
          return (
            <div
              key={e.key}
              className="finish"
              data-active={on || undefined}
              data-dark={e.dark || undefined}
              data-room={e.room ? '' : undefined}
              data-cutout={(!e.room && e.cutout) || undefined}
              style={{ '--bg': e.bg } as React.CSSProperties}
              onClick={() => choose(e.key)}
            >
              <div className="finish__media" aria-hidden="true">
                <span className="finish__ghost">{e.name}</span>
                <div className="finish__img">
                  {/* eslint-disable-next-line @next/next/no-img-element -- every edition is loaded with the section, so a switch never waits */}
                  <img src={e.room ?? e.image} alt="" loading="lazy" decoding="async" />
                </div>
              </div>
              <span className="finish__tag" aria-hidden="true">{labels.edition}</span>
              <div className="finish__info">
                <button type="button" className="finish__name" aria-pressed={on} aria-label={labels.show.replace('{name}', e.name)} onClick={(ev) => { ev.stopPropagation(); choose(e.key); }}>
                  {e.name}
                </button>
                <div className="finish__detail">
                  {material && <p className="finish__material">{material}</p>}
                  {e.note && <p className="finish__note">{e.note}</p>}
                  <Link
                    className="finish__choose link-line"
                    href={`${quoteHref}${quoteHref.includes('?') ? '&' : '?'}fabric=${encodeURIComponent(e.key)}`}
                    tabIndex={on ? 0 : -1}
                    onClick={(ev) => { ev.stopPropagation(); choose(e.key); }}
                  >
                    {labels.choose} <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Phone: swatches under the single panel */}
      <div className="finishes__swatches" role="group" aria-label={labels.title}>
        {editions.map((e) => (
          <button key={e.key} type="button" aria-pressed={e.key === active} onClick={() => choose(e.key)} style={{ '--bg': e.bg } as React.CSSProperties}>
            <span className="finishes__chip" aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={e.image} alt="" loading="lazy" decoding="async" />
            </span>
            <span className="finishes__chip-name">{e.name}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
