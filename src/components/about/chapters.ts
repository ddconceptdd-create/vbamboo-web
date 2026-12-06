/**
 * Layout and motion of the seven About chapters. Words, pictures and films come from
 * content/about/info.txt (in this order); this file only says how each chapter is set,
 * so a picture or film can be swapped in the content folder without touching the motion.
 *
 *   key      chapter id (#origin …), also the order key
 *   letter   oversized background glyph (decorative, hidden from screen readers)
 *   tone     'light' on ivory, 'dark' on moss or over a photograph (drives text and the indicator)
 *   depth    parallax travel in px: letter 60–120, pictures 30–60 (ParallaxScope halves it on tablets)
 *   pick     which listed picture (0-based) plays which role in this layout
 */
export type ChapterKey = 'origin' | 'material' | 'philosophy' | 'craft' | 'design' | 'space' | 'vision';

export type ChapterConfig = {
  key: ChapterKey;
  tone: 'light' | 'dark';
  letter?: { char: string; size: number; x: string; y: string; depth: number };
};

export const CHAPTERS: ChapterConfig[] = [
  { key: 'origin', tone: 'light', letter: { char: 'B', size: 46, x: '-3vw', y: '2%', depth: 90 } },
  { key: 'material', tone: 'light' },
  { key: 'philosophy', tone: 'dark', letter: { char: 'V', size: 50, x: '50%', y: '-6%', depth: 70 } },
  { key: 'craft', tone: 'light', letter: { char: 'C', size: 44, x: 'calc(100% - 30vw)', y: '6%', depth: 110 } },
  { key: 'design', tone: 'light', letter: { char: 'D', size: 34, x: '-4vw', y: '8%', depth: 80 } },
  { key: 'space', tone: 'dark' },
  { key: 'vision', tone: 'light', letter: { char: 'V', size: 42, x: 'calc(100% - 32vw)', y: '-4%', depth: 100 } },
];

/** Pictures per role. Indices follow the order of the "Ảnh:" lines in info.txt. */
export const PICKS = {
  origin: { shoot: 0 },
  material: { strip: 3, nodeA: 1, nodeB: 4, grove: 0 },
  // ratios: 4:5, 3:4, 16:9, 1:1, 4:5
  craft: [
    { i: 0, ratio: '4 / 5' },
    { i: 1, ratio: '3 / 4' },
    { i: 2, ratio: '16 / 9' },
    { i: 3, ratio: '1 / 1' },
    { i: 4, ratio: '4 / 5' },
  ],
  // sketch and finished photo of the same piece (different views: two panels, no morph)
  design: { photo: 0, sketch: 1, detail: 2, sketch2: 3, photo2: 4 },
} as const;
