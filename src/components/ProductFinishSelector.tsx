'use client';

import { useRef, useState } from 'react';
import { setSelection, useSelection } from '@/lib/selection';

export type Edition = {
  key: string;
  name: string;
  note: string;
  image: string;
  cutout: boolean;
  bg: string;
  dark: boolean;
};

type Props = {
  editions: Edition[];
  material: string;
  /** Keys that the version picker above also offers: choosing here selects them there too. */
  syncKeys: string[];
  labels: { eyebrow: string; title: string; lead: string; edition: string; choose: string; show: string };
};

/**
 * "Phiên bản vật liệu": the same piece in each of its colours, side by side.
 * Desktop: one panel open at a time (flex-grow 2.5 against 1, CSS-animated, so a
 * new click carries on from wherever the motion is). Phone: one 4:5 panel that
 * cross-fades, with swatches below and a sideways swipe.
 */
export default function ProductFinishSelector({ editions, material, syncKeys, labels }: Props) {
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
  const toPicker = () => {
    const to = document.getElementById('versions');
    if (!to) return;
    const bar = document.querySelector('.site-header')?.getBoundingClientRect().height ?? 0;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: to.getBoundingClientRect().top + window.scrollY - bar - 56, behavior: reduce ? 'auto' : 'smooth' });
  };

  return (
    <section id="editions" className="section finishes" aria-labelledby="finishes-h">
      <div className="finishes__head">
        <span className="eyebrow">{labels.eyebrow}</span>
        <h2 id="finishes-h" className="section-head__title">{labels.title}</h2>
        <p className="finishes__lead">{labels.lead}</p>
      </div>

      <div
        className="finishes__stage"
        style={{ '--n': editions.length } as React.CSSProperties}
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
              data-cutout={e.cutout || undefined}
              style={{ '--bg': e.bg } as React.CSSProperties}
              onClick={() => choose(e.key)}
            >
              <div className="finish__media" aria-hidden="true">
                <span className="finish__ghost">{e.name}</span>
                <div className="finish__img">
                  {/* eslint-disable-next-line @next/next/no-img-element -- every edition is loaded with the section, so a switch never waits */}
                  <img src={e.image} alt="" loading="lazy" decoding="async" />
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
                  {syncKeys.includes(e.key) && (
                    <button type="button" className="finish__choose link-line" tabIndex={on ? 0 : -1} onClick={(ev) => { ev.stopPropagation(); choose(e.key); toPicker(); }}>
                      {labels.choose} <span aria-hidden="true">→</span>
                    </button>
                  )}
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
