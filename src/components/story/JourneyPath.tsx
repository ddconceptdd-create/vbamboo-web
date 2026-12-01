'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * A thin hand-drawn line that runs through the whole story, behind the content.
 * It threads through each chapter marker ([data-journey-anchor]) on a level line just
 * above the chapter name, then swings out to the page margin and runs down the margin,
 * so it never crosses a heading or a paragraph. It draws itself with the scroll
 * (stroke-dashoffset, scrubbed); with reduced motion it is simply there.
 * Phones get a single gentle line in the left margin.
 *
 * Place it as the first child of a position:relative wrapper that holds the chapters.
 */
export default function JourneyPath() {
  const svg = useRef<SVGSVGElement>(null);
  const path = useRef<SVGPathElement>(null);

  useEffect(() => {
    const el = svg.current;
    const line = path.current;
    const host = el?.parentElement;
    if (!el || !line || !host) return;
    let st: ScrollTrigger | null = null;
    let tween: gsap.core.Tween | null = null;
    let raf = 0;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

    const build = () => {
      raf = 0;
      const box = host.getBoundingClientRect();
      const w = host.clientWidth;
      const h = host.offsetHeight; // not scrollHeight: that would include this svg and only ever grow
      el.setAttribute('viewBox', `0 0 ${w} ${h}`);
      el.style.height = `${h}px`;
      const pts = [...host.querySelectorAll<HTMLElement>('[data-journey-anchor]')].map((a) => {
        const r = a.getBoundingClientRect();
        return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top };
      });
      if (!pts.length) return;
      // margins: halfway into the container's side padding
      const c = host.querySelector<HTMLElement>('.container');
      const cr = c?.getBoundingClientRect();
      const pad = c ? parseFloat(getComputedStyle(c).paddingLeft) : 24;
      const left = cr ? cr.left - box.left + pad * 0.45 : 16;
      const right = cr ? cr.right - box.left - pad * 0.45 : w - 16;
      const end = h - 80;

      let d: string;
      if (w < 700) {
        // phones: one quiet line down the left margin, easing slightly at each chapter
        const x = Math.max(6, left);
        d = `M ${x} ${pts[0].y}`;
        let y0 = pts[0].y;
        for (const p of [...pts.slice(1), { x, y: end }]) {
          const m = (y0 + p.y) / 2;
          d += ` Q ${x + 5} ${m} ${x} ${p.y}`;
          y0 = p.y;
        }
      } else {
        const R = 150; // vertical room taken by each swing
        d = `M ${left} ${Math.max(0, pts[0].y - R * 1.4)}`;
        let side = left;
        pts.forEach((p, i) => {
          // swing in from the current margin to the marker, level with it
          d += ` C ${side} ${p.y - R * 0.2} ${p.x + (side < p.x ? -1 : 1) * Math.abs(p.x - side) * 0.55} ${p.y} ${p.x} ${p.y}`;
          // carry on across to the other margin and turn down
          const other = side === left ? right : left;
          d += ` C ${p.x + (other > p.x ? 1 : -1) * Math.abs(other - p.x) * 0.55} ${p.y} ${other} ${p.y + R * 0.2} ${other} ${p.y + R}`;
          // run down the margin with a slight organic wobble
          const next = i + 1 < pts.length ? pts[i + 1].y - R : end;
          let y = p.y + R;
          const segs = Math.max(1, Math.round((next - y) / 520));
          const step = (next - y) / segs;
          for (let k = 0; k < segs; k++) {
            const wob = (k % 2 ? -1 : 1) * 10 * (other === left ? 1 : -1);
            d += ` C ${other + wob} ${y + step / 3} ${other - wob} ${y + (2 * step) / 3} ${other} ${y + step}`;
            y += step;
          }
          side = other;
        });
      }
      line.setAttribute('d', d);
      const len = line.getTotalLength();
      line.style.strokeDasharray = `${len}`;
      st?.kill();
      tween?.kill();
      if (reduce.matches) {
        line.style.strokeDashoffset = '0';
        return;
      }
      tween = gsap.fromTo(line, { strokeDashoffset: len }, { strokeDashoffset: 0, ease: 'none', paused: true });
      st = ScrollTrigger.create({ trigger: host, start: 'top 55%', end: 'bottom 85%', scrub: 1.2, animation: tween });
    };

    const request = () => {
      if (!raf) raf = requestAnimationFrame(build);
    };
    build();
    const ro = new ResizeObserver(request);
    ro.observe(host);
    reduce.addEventListener('change', request);
    return () => {
      ro.disconnect();
      reduce.removeEventListener('change', request);
      cancelAnimationFrame(raf);
      st?.kill();
      tween?.kill();
    };
  }, []);

  return (
    <svg ref={svg} className="journey" aria-hidden="true" focusable="false" preserveAspectRatio="none">
      <path ref={path} className="journey__line" fill="none" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
