import type { CSSProperties } from 'react';

/**
 * A single huge serif glyph behind a chapter (B bamboo, V Vietnam/vision, C craft, D design).
 * Decorative: hidden from screen readers, never selectable, never above the content.
 * It may bleed off the edge like a magazine. Position and size come from chapters.ts;
 * the scroll travel (60–120px) is applied by the page's ParallaxScope through data-depth.
 */
export default function OversizedTypography({ char, size, x, y, depth }: { char: string; size: number; x: string; y: string; depth: number }) {
  return (
    <span className="ab-letter" aria-hidden="true" data-depth={depth} style={{ '--ls': size, '--lx': x, '--ly': y } as CSSProperties}>
      {char}
    </span>
  );
}
