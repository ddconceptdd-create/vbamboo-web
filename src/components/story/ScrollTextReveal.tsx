import type { CSSProperties, ElementType } from 'react';

type Props = {
  text: string;
  as?: ElementType;
  className?: string;
  id?: string;
  /** First delay in ms, then one step per phrase. */
  delay?: number;
  step?: number;
  /** Largest number of words shown together. */
  words?: number;
};

/**
 * Heading or narrative line that rises into place phrase by phrase as it enters the screen
 * (opacity 0 → 1, 20px → 0, 900ms, 120ms apart). Words are never split, so Vietnamese
 * diacritics stay intact, and the full sentence stays one text node for screen readers.
 * Driven by the shared RevealObserver ([data-reveal="rise"]); static with reduced motion.
 */
export default function ScrollTextReveal({ text, as: Tag = 'p', className = '', id, delay = 0, step = 120, words = 4 }: Props) {
  const chunks = phrases(text, words);
  return (
    <Tag className={`str ${className}`} id={id} aria-label={chunks.length > 1 ? text : undefined}>
      {chunks.map((c, i) => (
        <span key={i} aria-hidden={chunks.length > 1 ? true : undefined}>
          {i > 0 && ' '}
          <span className="str__p" data-reveal="rise" style={{ '--d': `${delay + i * step}ms` } as CSSProperties}>
            {c}
          </span>
        </span>
      ))}
    </Tag>
  );
}

/** Split at punctuation first, then into groups of at most `max` words. */
export function phrases(text: string, max = 4): string[] {
  const out: string[] = [];
  for (const part of text.trim().split(/(?<=[,.;:!?–—])\s+/)) {
    const w = part.split(/\s+/).filter(Boolean);
    const n = Math.ceil(w.length / max) || 1;
    const size = Math.ceil(w.length / n);
    for (let i = 0; i < w.length; i += size) out.push(w.slice(i, i + size).join(' '));
  }
  return out;
}
