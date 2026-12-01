/** What the Collections page hands to the client, already in one language. */
export type ExperienceProduct = {
  slug: string;
  href: string;
  name: string;
  type: string;
  image: string | null;
  /** A transparent studio picture instead of a photograph. */
  cutout: boolean;
  focus: string;
  alt: string;
};

export type ExperienceFilm = { src: string; mobile: string | null; poster: string | null; focus: string };

export type ExperienceCollection = {
  id: string;
  slug: string;
  /** The collection's own story page (also where the link goes without JavaScript). */
  href: string;
  name: string;
  tagline: string;
  intro: string;
  count: string;
  image: string | null;
  alt: string;
  focus: string;
  /** Furniture cut out of the same photograph, same frame: stands in front of the title. */
  cutout: string | null;
  film: ExperienceFilm | null;
  products: ExperienceProduct[];
};

export type ViewMode = 'overview' | 'opening' | 'detail' | 'closing';
export type VideoPlaybackState = 'idle' | 'loading' | 'playing' | 'paused' | 'error';

export type ExperienceLabels = {
  title: string;
  seeDetail: string;
  back: string;
  prev: string;
  next: string;
  show: string;
  of: string;
  drag: string;
  prevPiece: string;
  nextPiece: string;
  pieces: string;
  pause: string;
  play: string;
  more: string;
  less: string;
  story: string;
};
