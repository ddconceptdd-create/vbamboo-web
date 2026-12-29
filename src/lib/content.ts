import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { cache } from 'react';
import type { Bi, Locale } from '@/i18n';
import { CATEGORIES, t } from '@/i18n';
import {
  biField,
  cells,
  field,
  fieldAll,
  fileUrl,
  optionalFile,
  imagesIn,
  listFolders,
  listItems,
  num,
  readDoc,
  sectionOf,
  sectionText,
  slugOf,
  splitBi,
  warn,
  yes,
  zipBi,
  type Block,
  type Doc,
} from './folders';

/** Width / height of a product photo, read from its file header (JPEG, PNG, WebP); null when unknown. */
function galleryRatio(image: string | null): number | null {
  if (!image) return null;
  try {
    // fileUrl ends in /<product directory>/<filename>, possibly URL-encoded.
    const parts = image.split(/[?#]/, 1)[0].split('/').slice(-2).map(decodeURIComponent);
    if (parts.length !== 2 || parts.some((p) => !p || p === '.' || p === '..' || /[/\\:\0]/.test(p))) return null;
    const fd = fs.openSync(path.join(process.cwd(), 'content', 'products', ...parts), 'r');
    try {
      return readPhotoHeader(fd);
    } finally {
      fs.closeSync(fd);
    }
  } catch {
    return null;
  }
}

function readPhotoHeader(fd: number): number | null {
  const buf = Buffer.alloc(12);
  const read = (at: number, size: number) => fs.readSync(fd, buf, 0, size, at) === size;
  const ratio = (w: number, h: number) => (w > 0 && h > 0 ? w / h : null);
  if (!read(0, 12)) return null;

  if (buf.toString('hex', 0, 8) === '89504e470d0a1a0a' && buf.readUInt32BE(8) === 13) {
    if (!read(12, 12) || buf.toString('latin1', 0, 4) !== 'IHDR') return null;
    return ratio(buf.readUInt32BE(4), buf.readUInt32BE(8));
  }

  if (buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') {
    if (!read(12, 8)) return null;
    const size = buf.readUInt32LE(4);
    switch (buf.toString('latin1', 0, 4)) {
      case 'VP8 ':
        if (size < 10 || !read(20, 10) || buf.readUIntLE(3, 3) !== 0x2a019d) return null;
        return ratio(buf.readUInt16LE(6) & 0x3fff, buf.readUInt16LE(8) & 0x3fff);
      case 'VP8L': {
        if (size < 5 || !read(20, 5) || buf[0] !== 0x2f) return null;
        const bits = buf.readUInt32LE(1);
        return ratio((bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1);
      }
      case 'VP8X':
        if (size !== 10 || !read(20, 10)) return null;
        return ratio(buf.readUIntLE(4, 3) + 1, buf.readUIntLE(7, 3) + 1);
      default:
        return null;
    }
  }

  // JPEG: walk the segments by length up to the frame header.
  if (buf.readUInt16BE(0) !== 0xffd8) return null;
  let pos = 2;
  while (read(pos, 2) && buf[0] === 0xff) {
    const marker = buf[1];
    if (marker === 0xff) {
      pos++;
      continue;
    }
    pos += 2;
    if (marker === 0x00 || marker === 0xda || marker === 0xd9) return null;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (!read(pos, 2)) return null;
    const length = buf.readUInt16BE(0);
    if (length < 2) return null;
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      if (length < 8 || !read(pos + 3, 4)) return null;
      return ratio(buf.readUInt16BE(2), buf.readUInt16BE(0));
    }
    pos += length;
  }
  return null;
}

/**
 * Site content, read at build time from the content/ folder (see HUONG-DAN.txt).
 *
 * Drafts ("Draft: yes") are visible on local and preview builds only. On the
 * production domain they are removed, so nothing unapproved is published.
 */
export const IS_PRODUCTION = process.env.VERCEL_ENV === 'production' || process.env.SHOW_SAMPLES === '0';
const visible = <T extends { sample?: boolean }>(e: T) => !(IS_PRODUCTION && e.sample);

/**
 * Unpublished? "Status: draft | approved | published" (written by /admin);
 * older files use "Draft: yes | no". Only "published" reaches the live site.
 */
const isDraft = (doc: Doc) => {
  const status = field(doc, 'Status').trim().toLowerCase();
  return status ? status !== 'published' : yes(field(doc, 'Draft'));
};

/** "Order: 25" in info.txt, or the position in index.txt (× 10). */
const orderOf = (doc: Doc, position: number) => num(field(doc, 'Order')) ?? position;
const byOrder = <T extends { order: number }>(list: T[]) =>
  list.map((e, i) => ({ e, i })).sort((a, b) => a.e.order - b.e.order || a.i - b.i).map(({ e }) => e);

const EMPTY: Bi = { vi: '', en: '' };
const bi = (vi: string, en: string): Bi => ({ vi, en });

/* --------------------------------------------------------------------------
   Types
   -------------------------------------------------------------------------- */
export type Option = { key: string; name: Bi; detail: Bi; swatchColor: string; swatchImage: string | null };
export type DrawingView = 'plan' | 'front' | 'side' | 'rear' | 'all';
/** Which orthographic view a drawing is, from its caption (VI or EN). */
const drawingView = (caption: string): DrawingView =>
  /các hình chiếu|elevations and plan|views/i.test(caption)
    ? 'all'
    : /mặt bằng|plan/i.test(caption)
      ? 'plan'
      : /mặt sau|rear|back/i.test(caption)
        ? 'rear'
        : /bên|side/i.test(caption)
          ? 'side'
          : 'front';
export type GalleryKind = 'architectural' | 'studio' | 'detail';

export type Product = {
  slug: string;
  /** Product code (Code: …), shown only when given. */
  code: string;
  name: string;
  nameVi: string;
  sample: boolean;
  category: string;
  collection: string | null;
  order: number;
  featured: boolean;
  typeLabel: Bi;
  summary: Bi;
  story: Bi;
  heroImage: string | null;
  heroStyle: 'cutout' | 'photo';
  cardImage: string | null;
  /** object-position of the hover crop (CardPhoto: file | x | y). */
  cardFocus: string;
  /** Card studio shot already composed on the master studio background (StudioPhoto), 4:5. */
  studioImage: string | null;
  /** The same shot on other grounds (card-bg-2.webp, card-bg-3.webp); one is picked at random per visit. */
  cardGrounds: string[];
  /** Picture in the Collections page gallery, cropped 4:5 (GalleryPhoto: file | x | y), else the room photo. */
  galleryCard: { image: string | null; cutout: boolean; focus: string };
  /** Transparent version of a white-background studio shot (CardCutout), for the card's studio background. */
  cardCutout: string | null;
  heroAlt: Bi;
  gallery: { image: string | null; kind: GalleryKind; alt: Bi; ratio: number | null }[];
  dimensions: { width: number | null; depth: number | null; height: number | null; seatHeight: number | null; approved: boolean };
  features: Bi[];
  materials: { label: Bi; value: Bi }[];
  materialSwatches: { image: string | null; name: Bi }[];
  frameFinishes: Option[];
  upholstery: Option[];
  versionImages: { finish: string; fabric: string; image: string | null }[];
  /** line: the same drawing as charcoal lines on a transparent ground (scripts/drawings-to-line.mjs). */
  drawings: { image: string | null; line: string | null; view: DrawingView; caption: Bi; background: 'light' | 'dark' }[];
  downloads: { label: Bi; kind: 'sheet' | '2d' | '3d'; file: string | null }[];
  collectionImage: string | null;
  prices: { vnd: number | null; usd: number | null; approved: boolean };
  /** Full-screen opening photo (HeroPhoto, else the first room photo), its mobile crop and focal points. */
  opening: { image: string | null; mobile: string | null; focus: string; focusMobile: string };
  editionMaterial: Bi | null;
  /** EditionFocus: x y — which part of the room views stays in sight when a panel is narrow. */
  editionFocus: string;
  editions: { key: string; name: Bi; note: Bi; image: string; room: string | null; cutout: boolean; bg: string; dark: boolean }[];
  /** Background film that takes over the opening photo (video.mp4 in the folder). */
  film: { src: string; mobile: string | null } | null;
  /** One full turn of the piece (turntable.mp4 in the folder), shown in the product story. */
  turntable: string | null;
  /** Third line of the opening title: Designer field, "-" hides it, empty = brand. */
  designer: Bi | null;
  /** One centred line for the design statement (Statement: VI | EN). Empty = hidden. */
  statement: Bi;
  /** StatementDraft: VI | EN, a line still awaiting VBamboo's approval. Shown on previews only, never in production. */
  statementDraft: Bi;
  /** Where the piece is meant to be used (Usage: VI | EN). */
  usage: Bi;
  /** Showcase on the Products page: the cut-out on its own (cutout.webp, else CardCutout, else the cut-out Photo),
      the edition it shows (CutoutEdition: key) and edition cut-outs (edition-<key>-cut.webp). */
  showcase: { cutout: string | null; edition: string; editionCutouts: Record<string, string> };
  /** Turntable for the showcase: spin-01.webp, spin-02.webp… (12 or more = a full turn), SpinStart: n (first frame shown). */
  spin: { frames: string[]; start: number };
  /** Notes that appear while the piece is turned (SpinNote: from-to | x | y | left/right | VI | EN). */
  spinNotes: { from: number; to: number; x: number; y: number; side: 'left' | 'right'; text: Bi }[];
  /** Notes pinned to a point of the 3D model (ModelNote: x y z | nx ny nz | VI | EN), three at most. */
  modelNotes: { position: string; normal: string; text: Bi }[];
  /** glTF/GLB model for the 360° viewer ("Model: chair.glb"), optional USDZ for iPhone AR. */
  model: { src: string; poster: string | null; ios: string | null } | null;
};

export type Collection = {
  /** The folder, e.g. 03-the-nobility. */
  id: string;
  slug: string;
  name: string;
  sample: boolean;
  order: number;
  tagline: Bi;
  intro: Bi;
  story: Bi;
  heroImage: string | null;
  heroAlt: Bi;
  sketch: string | null;
  textures: { image: string | null; caption: Bi }[];
  settingImage: string | null;
  settingAlt: Bi;
  /** Where the name sits in the opening image's negative space, and its tone. */
  namePosition: NamePosition;
  nameTone: 'light' | 'dark';
  /** Pieces visible in the opening image: product address + position in % of the photo. */
  hotspots: { slug: string; x: number; y: number }[];
  /** Home-page collections showcase: the catalogue's opening photograph and where its subject sits. */
  opening: string | null;
  openingFocus: string;
  /** Collections page, full screen: HeroPhoto (else Photo), its focal point, and the optional
      furniture cut-out of the very same photograph (HeroCutout) that stands in front of the name. */
  cinema: { image: string | null; focus: string; cutout: string | null };
  /** Own background film (Film: file.mp4, or video.mp4 in the folder); otherwise the featured piece's film is used. */
  film: { src: string; mobile: string | null } | null;
  filmPoster: string | null;
  filmFocus: string;
  /** Piece whose film represents the collection (FilmProduct), else the first piece that has a film. */
  featuredProductId: string | null;
  /** Addresses of its pieces, from the Collection: line of each product. */
  productIds: string[];
};

export type NamePosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center';
const POSITIONS: NamePosition[] = ['top-left', 'top-right', 'bottom-left', 'bottom-right', 'center'];

export type Store = {
  slug: string;
  name: string;
  sample: boolean;
  kind: 'showroom' | 'dealer' | 'visit';
  order: number;
  city: Bi;
  country: Bi;
  address: Bi;
  hours: Bi;
  phone: string;
  email: string;
  mapsUrl: string | null;
  appointmentRequired: boolean;
  bookingUrl: string | null;
  image: string | null;
};

/* --------------------------------------------------------------------------
   Helpers
   -------------------------------------------------------------------------- */
const both = (doc: Doc, pick: (b: Block) => string): Bi => bi(pick(doc.vi), pick(doc.en));
const url = (v: string) => (/^https?:\/\//i.test(v.trim()) ? v.trim() : null);
const kindOf = (file: string): GalleryKind => (/^studio/i.test(file) ? 'studio' : /^detail/i.test(file) ? 'detail' : 'architectural');
const KIND_ORDER: GalleryKind[] = ['architectural', 'studio', 'detail'];
const RESERVED = /^(spin[-_]?\d|silhouette|cutout|drawing|swatch|version|edition|cover|card)/i;

function option(doc: Doc, value: string): Option {
  const [key = '', vi = '', en = '', look = ''] = cells(value);
  return {
    key: key.toLowerCase(),
    name: bi(vi, en || vi),
    detail: EMPTY,
    swatchColor: look.startsWith('#') ? look : '',
    swatchImage: look && !look.startsWith('#') ? fileUrl(doc, look) : null,
  };
}

/** "Label: value" lines become label/value rows; plain lines are values only. */
function materialRows(doc: Doc) {
  const names = ['chất liệu', 'vật liệu', 'materials', 'material'];
  const split = (l: string) => {
    const i = l.indexOf(': ');
    return i > 0 ? { label: l.slice(0, i).trim(), value: l.slice(i + 2).trim() } : { label: '', value: l };
  };
  const vi = listItems(sectionOf(doc.vi, names)).map(split);
  const en = listItems(sectionOf(doc.en, names)).map(split);
  return Array.from({ length: Math.max(vi.length, en.length) }, (_, i) => ({
    label: bi(vi[i]?.label ?? '', en[i]?.label ?? ''),
    value: bi(vi[i]?.value ?? '', en[i]?.value ?? ''),
  }));
}

/* --------------------------------------------------------------------------
   Products
   -------------------------------------------------------------------------- */
function readProduct(folder: string, order: number): Product | null {
  const doc = readDoc(`products/${folder}`);
  if (!doc) return null;
  const nameBi = biField(doc, 'Name');
  const name = nameBi.en || nameBi.vi || folder;
  const category = field(doc, 'Category').toLowerCase();
  if (!CATEGORIES.some((c) => c.slug === category)) warn(`content/${doc.dir}: unknown Category "${category}"`);

  const photoFile = field(doc, 'Photo');
  const style = /^photo/i.test(field(doc, 'PhotoStyle')) ? 'photo' : 'cutout';
  const studioImage = fileUrl(doc, field(doc, 'StudioPhoto'));
  const cardGrounds: string[] = [];
  if (studioImage) {
    const second = optionalFile(doc, 'card-bg-2.webp');
    const third = optionalFile(doc, 'card-bg-3.webp');
    // Preserve the original in the second slot when only card-bg-3 exists.
    if (second || third) cardGrounds.push(second ?? studioImage);
    if (third) cardGrounds.push(third);
  }
  const drawingsRaw = fieldAll(doc, 'Drawing').map(cells);
  const swatchesRaw = fieldAll(doc, 'Swatch').map(cells);
  const finishes = fieldAll(doc, 'Finish').map((v) => option(doc, v));
  const fabrics = fieldAll(doc, 'Fabric').map((v) => option(doc, v));
  // Material editions (one panel each in the versions section): key | Tên | Name | file | #bg | mô tả | description
  const editions = fieldAll(doc, 'Edition')
    .map((v) => {
      const [key = '', vi = '', en = '', file = '', bg = '', nVi = '', nEn = ''] = cells(v);
      const image = fileUrl(doc, file);
      if (!key || !image) return null;
      const hex = /^#[0-9a-f]{6}$/i.test(bg) ? bg : '#d9cfc0';
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
      const editionKey = key.toLowerCase();
      // edition-<key>-room.jpg: the edition in a full room view, fills its panel
      const room = optionalFile(doc, `edition-${editionKey}-room.jpg`) ?? null;
      return {
        key: editionKey,
        name: bi(vi, en || vi),
        note: bi(nVi, nEn || nVi),
        image,
        room,
        // a transparent cut-out (…-cut.png / .webp) stands on the panel colour; a photograph fills the panel
        cutout: !room && /-cut\.(png|webp)$/i.test(file),
        bg: hex,
        dark: 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.45,
      };
    })
    .filter((e): e is NonNullable<typeof e> => !!e);
  const versions = fieldAll(doc, 'VersionPhoto').map((v) => {
    const [combo = '', file = ''] = cells(v);
    const [finish = '', fabric = ''] = combo.split('+').map((s) => s.trim().replace(/^\*$/, '').toLowerCase());
    return { finish, fabric, image: fileUrl(doc, file) };
  });

  // Gallery: photos by role (Hero/Room/Studio/Detail, written by /admin), or the
  // files listed in Images, or "all" = every photo in the folder, architectural → studio → detail.
  const roles: { file: string; kind: GalleryKind }[] = [
    ...fieldAll(doc, 'Hero').map((file) => ({ file, kind: 'architectural' as const })),
    ...fieldAll(doc, 'Room').map((file) => ({ file, kind: 'architectural' as const })),
    ...fieldAll(doc, 'Studio').map((file) => ({ file, kind: 'studio' as const })),
    ...fieldAll(doc, 'Detail').map((file) => ({ file, kind: 'detail' as const })),
  ];
  const roleKind = new Map(roles.map((r) => [r.file, r.kind]));
  const imagesField = field(doc, 'Images');
  let files: string[];
  if (roles.length) {
    files = roles.map((r) => r.file);
  } else if (!imagesField || /^all$/i.test(imagesField)) {
    const used = new Set([photoFile, ...drawingsRaw.map((d) => d[0]), ...swatchesRaw.map((s) => s[0])].map((f) => f?.toLowerCase()));
    files = imagesIn(doc)
      .filter((f) => !used.has(f.toLowerCase()) && !RESERVED.test(f))
      .sort((a, b) => KIND_ORDER.indexOf(kindOf(a)) - KIND_ORDER.indexOf(kindOf(b)) || a.localeCompare(b, 'en', { numeric: true }));
  } else {
    files = imagesField.split(',').map((f) => f.trim()).filter(Boolean);
  }
  const altFor: Record<GalleryKind, Bi> = {
    architectural: bi(`${name} trong không gian kiến trúc`, `${name} in an architectural setting`),
    studio: bi(`${name}, ảnh studio`, `${name}, studio view`),
    detail: bi(`Chi tiết ${name}`, `${name}, detail`),
  };
  const gallery = files
    .map((f) => {
      const kind = roleKind.get(f) ?? kindOf(f);
      const image = fileUrl(doc, f);
      return { image, kind, alt: altFor[kind], ratio: galleryRatio(image) };
    })
    .filter((g) => g.image);

  const [width = null, depth = null, height = null] = (field(doc, 'Size').match(/\d+/g) ?? []).map(Number);
  const heroImage = fileUrl(doc, photoFile) ?? gallery[0]?.image ?? null;
  // CardPhoto: file | x | y — the room view shown on hover, cropped 4:5 around x% y% so the piece stays whole.
  const [cardFile = '', cardX = '', cardY = ''] = cells(field(doc, 'CardPhoto'));
  const card = fileUrl(doc, cardFile) ?? gallery.find((g) => g.kind === 'architectural')?.image ?? null;

  const intro = (b: Block) => b.paragraphs;
  const features = zipBi(
    listItems(sectionOf(doc.vi, ['đặc điểm thiết kế', 'đặc điểm', 'design features', 'features'])),
    listItems(sectionOf(doc.en, ['design features', 'features', 'đặc điểm thiết kế', 'đặc điểm'])),
  );

  return {
    slug: slugOf(doc),
    code: field(doc, 'Code'),
    name,
    nameVi: nameBi.vi !== nameBi.en ? nameBi.vi : '',
    sample: isDraft(doc),
    category,
    collection: field(doc, 'Collection').toLowerCase().replace(/^\d+[-_ .]*/, '') || null,
    order: orderOf(doc, order),
    featured: yes(field(doc, 'Featured')),
    typeLabel: biField(doc, 'Type'),
    summary: bi(intro(doc.vi)[0] ?? '', intro(doc.en)[0] ?? ''),
    story: bi(intro(doc.vi).slice(1).join('\n\n'), intro(doc.en).slice(1).join('\n\n')),
    heroImage,
    heroStyle: style,
    cardImage: card,
    cardFocus: focusOf(`${cardX} ${cardY}`),
    studioImage,
    cardGrounds,
    cardCutout: fileUrl(doc, field(doc, 'CardCutout')),
    galleryCard: (() => {
      const [file = '', x = '', y = ''] = cells(field(doc, 'GalleryPhoto'));
      const photo = fileUrl(doc, file) ?? card;
      return { image: photo ?? fileUrl(doc, field(doc, 'CardCutout')) ?? heroImage, cutout: !photo && style === 'cutout', focus: focusOf(`${x} ${y}`) };
    })(),
    heroAlt: bi(`${name}, toàn bộ sản phẩm`, `${name}, full view`),
    gallery,
    dimensions: { width, depth, height, seatHeight: num(field(doc, 'SeatHeight')), approved: yes(field(doc, 'SizeApproved')) },
    features,
    materials: materialRows(doc),
    materialSwatches: swatchesRaw.map(([f = '', vi = '', en = '']) => ({ image: fileUrl(doc, f), name: bi(vi, en || vi) })),
    frameFinishes: finishes,
    // Editions double as the upholstery choice on the quote form when no Fabric lines are given.
    upholstery: fabrics.length || editions.length < 2 ? fabrics : editions.map((e) => ({ key: e.key, name: e.name, detail: e.note, swatchColor: '', swatchImage: null })),
    versionImages: versions,
    drawings: drawingsRaw.map(([f = '', vi = '', en = '', colour = '']) => ({
      image: fileUrl(doc, f),
      line: f ? optionalFile(doc, f.replace(/\.[a-z0-9]+$/i, '') + '-line.webp') : null,
      view: drawingView(`${vi} ${en}`),
      caption: bi(vi, en || vi),
      background: /^(green|xanh|dark|tối)/i.test(colour) ? 'dark' : 'light',
    })),
    downloads: fieldAll(doc, 'Download').map((v) => {
      const [f = '', kind = 'sheet', vi = '', en = ''] = cells(v);
      const k = (['sheet', '2d', '3d'] as const).find((x) => x === kind.toLowerCase()) ?? 'sheet';
      return { label: bi(vi, en || vi), kind: k, file: fileUrl(doc, f) };
    }),
    collectionImage: fileUrl(doc, field(doc, 'CollectionPhoto')),
    opening: {
      image: fileUrl(doc, field(doc, 'HeroPhoto')) ?? gallery.find((g) => g.kind === 'architectural')?.image ?? null,
      mobile: fileUrl(doc, field(doc, 'HeroPhotoMobile')),
      focus: focusOf(field(doc, 'HeroFocus')),
      focusMobile: field(doc, 'HeroFocusMobile') ? focusOf(field(doc, 'HeroFocusMobile')) : focusOf(field(doc, 'HeroFocus')),
    },
    editionMaterial: field(doc, 'EditionMaterial') ? biField(doc, 'EditionMaterial') : null,
    editionFocus: focusOf(field(doc, 'EditionFocus')),
    editions,
    // Background film for the opening: "Video: file.mp4", or simply video.mp4 dropped in the folder
    // (video-mobile.mp4 alongside, optional, is served to phones and tablets).
    film: (() => {
      const own = field(doc, 'Video');
      const src = (own && /\.(mp4|webm)$/i.test(own) ? fileUrl(doc, own) : null) ?? optionalFile(doc, 'video.mp4', 'video.webm');
      return src ? { src, mobile: optionalFile(doc, 'video-mobile.mp4', 'video-mobile.webm') } : null;
    })(),
    turntable: optionalFile(doc, 'turntable.mp4', 'turntable.webm'),
    statement: biField(doc, 'Statement'),
    statementDraft: biField(doc, 'StatementDraft'),
    usage: biField(doc, 'Usage'),
    designer: /^-$/.test(field(doc, 'Designer')) ? null : field(doc, 'Designer') ? biField(doc, 'Designer') : bi('VBamboo Design', 'VBamboo Design'),
    prices: { vnd: num(field(doc, 'PriceVND')), usd: num(field(doc, 'PriceUSD')), approved: yes(field(doc, 'PriceApproved')) },
    showcase: {
      cutout: optionalFile(doc, 'cutout.webp', 'cutout.png') ?? fileUrl(doc, field(doc, 'CardCutout')) ?? (style === 'cutout' ? heroImage : null),
      edition: field(doc, 'CutoutEdition').toLowerCase(),
      editionCutouts: Object.fromEntries(
        editions
          .map((e) => [e.key, optionalFile(doc, `edition-${e.key}-cut.webp`, `edition-${e.key}-cut.png`)] as const)
          .filter((x): x is readonly [string, string] => !!x[1]),
      ),
    },
    spin: (() => {
      const frames = imagesIn(doc)
        .filter((f) => /^spin[-_]?\d+\.(webp|png|jpe?g)$/i.test(f))
        .map((f) => fileUrl(doc, f))
        .filter((u): u is string => !!u);
      return { frames, start: Math.min(Math.max(0, (num(field(doc, 'SpinStart')) ?? 1) - 1), Math.max(0, frames.length - 1)) };
    })(),
    spinNotes: fieldAll(doc, 'SpinNote')
      .map(cells)
      .map(([range = '', x = '', y = '', side = '', vi = '', en = '']) => {
        const [from = 0, to = from] = (range.match(/\d+/g) ?? []).map(Number);
        return { from, to, x: Number(x), y: Number(y), side: /^(l|trái|trai)/i.test(side) ? ('left' as const) : ('right' as const), text: bi(vi, en || vi) };
      })
      .filter((s) => s.text.vi && s.x >= 0 && s.x <= 100 && s.y >= 0 && s.y <= 100),
    modelNotes: fieldAll(doc, 'ModelNote')
      .map(cells)
      .map(([position = '', normal = '', vi = '', en = '']) => ({ position, normal, text: bi(vi, en || vi) }))
      .filter((n) => /^\S+ \S+ \S+$/.test(n.position) && /^\S+ \S+ \S+$/.test(n.normal) && n.text.vi)
      .slice(0, 3),
    model: (() => {
      const src = fileUrl(doc, field(doc, 'Model'));
      if (!src) return null;
      if (!/\.(glb|gltf)$/i.test(src)) {
        warn(`content/${doc.dir}: Model must be a .glb or .gltf file`);
        return null;
      }
      return { src, poster: fileUrl(doc, field(doc, 'ModelPoster')) ?? heroImage, ios: fileUrl(doc, field(doc, 'ModelIOS')) };
    })(),
  };
}

export const getProducts = cache(async (): Promise<Product[]> => {
  const all = byOrder(
    listFolders('products')
      .map((f, i) => readProduct(f, (i + 1) * 10))
      .filter((p): p is Product => Boolean(p)),
  );
  const seen = new Set<string>();
  return all.filter(visible).filter((p) => {
    if (seen.has(p.slug)) {
      warn(`two products use the address "${p.slug}"; the second is skipped`);
      return false;
    }
    seen.add(p.slug);
    return true;
  });
});

export const getProduct = cache(async (slug: string) => (await getProducts()).find((p) => p.slug === slug) ?? null);

/* --------------------------------------------------------------------------
   Collections
   -------------------------------------------------------------------------- */
/** "40 70" or "40% 70%" → "40% 70%" (CSS object-position); anything else → centre. */
function focusOf(v: string) {
  const n = v.match(/\d+(?:[.,]\d+)?/g)?.slice(0, 2).map((x) => Math.min(100, parseFloat(x.replace(',', '.'))));
  return n && n.length === 2 ? `${n[0]}% ${n[1]}%` : '50% 50%';
}

export const getCollections = cache(async (): Promise<Collection[]> => {
  const products = await getProducts();
  const list = listFolders('collections')
    .map((folder, i): Collection | null => {
      const doc = readDoc(`collections/${folder}`);
      if (!doc) return null;
      const name = field(doc, 'Name') || folder;
      const quote = ['trích dẫn', 'quote'];
      const slug = slugOf(doc);
      const pieces = products.filter((p) => p.collection === slug);
      const filmProduct = field(doc, 'FilmProduct').toLowerCase().replace(/^\d+[-_ .]*/, '');
      const featured = pieces.find((p) => p.slug === filmProduct);
      if (filmProduct && !featured) warn(`content/${doc.dir}: FilmProduct "${filmProduct}" is not a visible piece of this collection`);
      const ownFilm = field(doc, 'Film');
      const filmSrc = (/\.(mp4|webm)$/i.test(ownFilm) ? fileUrl(doc, ownFilm) : null) ?? optionalFile(doc, 'video.mp4', 'video.webm');
      return {
        id: folder,
        slug,
        name,
        sample: isDraft(doc),
        order: orderOf(doc, (i + 1) * 10),
        tagline: biField(doc, 'Tagline'),
        intro: both(doc, (b) => b.paragraphs.join('\n\n')),
        story: both(doc, (b) => sectionText(sectionOf(b, quote))),
        heroImage: fileUrl(doc, field(doc, 'Photo')),
        heroAlt: field(doc, 'PhotoAlt') ? biField(doc, 'PhotoAlt') : bi(`Không gian mở đầu bộ sưu tập ${name}`, `Opening view of the ${name} collection`),
        sketch: fileUrl(doc, field(doc, 'Sketch')),
        textures: fieldAll(doc, 'Texture').map((v) => {
          const [f = '', vi = '', en = ''] = cells(v);
          return { image: fileUrl(doc, f), caption: bi(vi, en || vi) };
        }),
        settingImage: fileUrl(doc, field(doc, 'Setting')),
        settingAlt: bi(`Các thiết kế ${name} trong không gian`, `${name} pieces in their setting`),
        namePosition: POSITIONS.find((p) => p === field(doc, 'NamePosition').trim().toLowerCase()) ?? 'bottom-left',
        nameTone: /^(dark|tối|toi)/i.test(field(doc, 'NameTone')) ? 'dark' : 'light',
        hotspots: fieldAll(doc, 'Hotspot')
          .map(cells)
          .map(([slug = '', x = '', y = '']) => ({ slug: slug.toLowerCase().replace(/^\d+[-_ .]*/, ''), x: parseFloat(x.replace(",", ".")), y: parseFloat(y.replace(",", ".")) }))
          .filter((h) => h.slug && h.x >= 0 && h.x <= 100 && h.y >= 0 && h.y <= 100),
        opening: fileUrl(doc, field(doc, 'Opening')),
        openingFocus: focusOf(field(doc, 'OpeningFocus')),
        cinema: {
          image: fileUrl(doc, field(doc, 'HeroPhoto')) ?? fileUrl(doc, field(doc, 'Photo')),
          focus: focusOf(field(doc, 'HeroFocus')),
          cutout: fileUrl(doc, field(doc, 'HeroCutout')),
        },
        film: filmSrc ? { src: filmSrc, mobile: optionalFile(doc, 'video-mobile.mp4', 'video-mobile.webm') } : null,
        filmPoster: fileUrl(doc, field(doc, 'FilmPoster')),
        filmFocus: focusOf(field(doc, 'FilmFocus')),
        featuredProductId: (featured ?? pieces.find((p) => p.film) ?? pieces[0])?.slug ?? null,
        productIds: pieces.map((p) => p.slug),
      };
    })
    .filter((c): c is Collection => Boolean(c))
    .filter(visible);
  return byOrder(list);
});

export const getCollection = cache(async (slug: string) => (await getCollections()).find((c) => c.slug === slug) ?? null);

/* --------------------------------------------------------------------------
   Stores
   -------------------------------------------------------------------------- */
export const getStores = cache(async (): Promise<Store[]> => {
  const list = listFolders('stores')
    .map((folder, i): Store | null => {
      const doc = readDoc(`stores/${folder}`);
      if (!doc) return null;
      const lines = (b: Bi): Bi => ({ vi: b.vi.replace(/\s*;\s*/g, '\n'), en: b.en.replace(/\s*;\s*/g, '\n') });
      return {
        slug: slugOf(doc),
        name: field(doc, 'Name') || folder,
        sample: isDraft(doc),
        kind: /^dealer|đại lý/i.test(field(doc, 'Kind')) ? 'dealer' : /^(visit|address|địa chỉ|tham quan)/i.test(field(doc, 'Kind')) ? 'visit' : 'showroom',
        order: orderOf(doc, (i + 1) * 10),
        city: biField(doc, 'City'),
        country: biField(doc, 'Country'),
        address: lines(biField(doc, 'Address')),
        hours: lines(biField(doc, 'Hours')),
        phone: field(doc, 'Tel') || field(doc, 'Phone'),
        email: field(doc, 'Email'),
        mapsUrl: url(field(doc, 'Map')),
        appointmentRequired: yes(field(doc, 'Appointment')),
        bookingUrl: url(field(doc, 'Booking')),
        image: fileUrl(doc, field(doc, 'Photo')),
      };
    })
    .filter((s): s is Store => Boolean(s))
    .filter(visible);
  return byOrder(list);
});

/* --------------------------------------------------------------------------
   Projects (content/projects/<NN-slug>/info.txt)
   -------------------------------------------------------------------------- */
export const PROJECT_TYPES = ['resort', 'hotel', 'villa', 'residence', 'cafe', 'restaurant', 'office', 'other'] as const;
export type ProjectType = (typeof PROJECT_TYPES)[number];

export type Project = {
  slug: string;
  name: Bi;
  sample: boolean;
  placeholder: boolean;
  order: number;
  type: ProjectType;
  location: Bi;
  year: string;
  client: string;
  pieces: number | null;
  hero: string | null;
  heroFocus: string;
  gallery: string[];
  products: string[];
  intro: Bi;
  need: Bi;
  solution: Bi;
  quote: { text: Bi; by: Bi } | null;
};

const quoteOf = (s: ReturnType<typeof sectionOf>) => {
  const lines = paragraphs2(sectionText(s));
  const by = lines.find((l) => /^[—–-]\s*/.test(l)) ?? '';
  return { text: lines.filter((l) => l !== by).join('\n\n'), by: by.replace(/^[—–-]\s*/, '') };
};
const paragraphs2 = (t: string) => t.split(/\n+/).map((l) => l.trim()).filter(Boolean);

export const getProjects = cache(async (): Promise<Project[]> => {
  const list = listFolders('projects')
    .map((folder, i): Project | null => {
      const doc = readDoc(`projects/${folder}`);
      if (!doc) return null;
      const type = field(doc, 'Type').toLowerCase().trim();
      const imagesField = field(doc, 'Images');
      const photo = field(doc, 'Photo');
      const files =
        !imagesField || /^all$/i.test(imagesField)
          ? imagesIn(doc).filter((f) => f.toLowerCase() !== photo.toLowerCase() && !RESERVED.test(f))
          : imagesField.split(',').map((f) => f.trim()).filter(Boolean);
      const qVi = quoteOf(sectionOf(doc.vi, ['trích dẫn', 'quote']));
      const qEn = quoteOf(sectionOf(doc.en, ['quote', 'trích dẫn']));
      return {
        slug: slugOf(doc),
        name: biField(doc, 'Name'),
        sample: isDraft(doc),
        placeholder: yes(field(doc, 'Placeholder')),
        order: orderOf(doc, (i + 1) * 10),
        type: (PROJECT_TYPES as readonly string[]).includes(type) ? (type as ProjectType) : 'other',
        location: biField(doc, 'Location'),
        year: field(doc, 'Year'),
        client: field(doc, 'Client'),
        pieces: num(field(doc, 'Pieces')),
        hero: fileUrl(doc, photo) ?? fileUrl(doc, files[0] ?? ''),
        heroFocus: focusOf(field(doc, 'HeroFocus')),
        gallery: files.map((f) => fileUrl(doc, f)).filter((u): u is string => Boolean(u)),
        products: field(doc, 'Products').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean),
        intro: bi(doc.vi.paragraphs[0] ?? '', doc.en.paragraphs[0] ?? doc.vi.paragraphs[0] ?? ''),
        need: bi(sectionText(sectionOf(doc.vi, ['nhu cầu', 'need'])), sectionText(sectionOf(doc.en, ['need', 'nhu cầu']))),
        solution: bi(sectionText(sectionOf(doc.vi, ['giải pháp', 'solution'])), sectionText(sectionOf(doc.en, ['solution', 'giải pháp']))),
        quote: qVi.text || qEn.text ? { text: bi(qVi.text, qEn.text || qVi.text), by: bi(qVi.by, qEn.by || qVi.by) } : null,
      };
    })
    .filter((x): x is Project => Boolean(x))
    .filter(visible);
  return byOrder(list);
});

export const getProject = cache(async (slug: string) => (await getProjects()).find((p) => p.slug === slug) ?? null);

/* --------------------------------------------------------------------------
   Pages
   -------------------------------------------------------------------------- */
/** "Video: https://youtu.be/ID" (or a YouTube watch/embed link), or a file in the folder (hero.mp4). */
function videoOf(doc: Doc, value: string): { kind: 'youtube'; id: string } | { kind: 'file'; src: string } | null {
  const v = value.trim();
  if (!v) return null;
  const yt = v.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/i);
  if (yt) return { kind: 'youtube', id: yt[1] };
  if (/^[\w-]{11}$/.test(v) && !/\./.test(v)) return { kind: 'youtube', id: v };
  const src = fileUrl(doc, v);
  if (src && /\.(mp4|webm)$/i.test(src)) return { kind: 'file', src };
  warn(`content/${doc.dir}: Video "${v}" is not a YouTube link or an .mp4/.webm file in the folder`);
  return null;
}

export const getHome = cache(async () => {
  const doc = readDoc('home');
  if (!doc) return null;
  // group-<category>.webp: every kind of furniture composed at one real-world scale
  const groupImages: Record<string, string> = {};
  for (const { slug } of CATEGORIES) {
    const image = optionalFile(doc, `group-${slug}.webp`);
    if (image) groupImages[slug] = image;
  }
  const text = (names: string[]) => both(doc, (b) => sectionText(sectionOf(b, names)));
  return {
    groupImages,
    heroCollection: field(doc, 'Collection').toLowerCase().replace(/^\d+[-_ .]*/, '') || null,
    heroImage: fileUrl(doc, field(doc, 'Photo')),
    heroImageMobile: fileUrl(doc, field(doc, 'PhotoMobile')),
    heroAlt: biField(doc, 'PhotoAlt'),
    video: videoOf(doc, field(doc, 'Video')),
    heroTitle: biField(doc, 'HeroTitle'),
    introTitle: biField(doc, 'IntroTitle'),
    introText: text(['giới thiệu', 'introduction', 'intro']),
    curatedTitle: biField(doc, 'CuratedTitle'),
    workshopTitle: biField(doc, 'WorkshopTitle'),
    workshopText: text(['xưởng', 'xưởng & con người', 'workshop']),
    workshopImages: fieldAll(doc, 'Workshop').map((v) => {
      const [f = '', vi = '', en = ''] = cells(v);
      return { image: fileUrl(doc, f), caption: bi(vi, en || vi) };
    }),
  };
});

export type AboutImage = { src: string | null; file: string; caption: Bi };
export type AboutChapter = { eyebrow: Bi; title: Bi; text: Bi; statement: Bi; images: AboutImage[] };

/**
 * About page as a story in chapters (## Name | Title). Inside a chapter:
 *   Ảnh/Photo: file | Chú thích | Caption   (one line per picture; the first is the main one)
 *   Tuyên ngôn/Statement: one short line
 * A listed picture whose file is missing keeps its place (src null → blurred tile).
 */
export const getAbout = cache(async () => {
  const doc = readDoc('about');
  if (!doc) return null;
  const special = ['trích dẫn', 'quote', 'giá trị cốt lõi', 'core values', 'values'];
  const PIC = /^\s*(?:Ảnh|Anh|Photo|Image)\s*:\s*(.*)$/i;
  const STATEMENT = /^\s*(?:Tuyên ngôn|Tuyen ngon|Statement)\s*:\s*(.*)$/i;
  const chapters = (b: Block) =>
    b.sections
      .filter((s) => !special.includes(s.heading.toLowerCase()))
      .map((s) => {
        const [eyebrow, title] = s.heading.includes('|') ? cells(s.heading) : ['', s.heading];
        const pics = s.lines.map((l) => l.match(PIC)?.[1]).filter((v): v is string => Boolean(v?.trim())).map(cells);
        const statement = s.lines.map((l) => l.match(STATEMENT)?.[1]).find(Boolean) ?? '';
        const lines = s.lines.filter((l) => !PIC.test(l) && !STATEMENT.test(l));
        return { eyebrow, title, pics, statement: statement.trim(), text: sectionText({ heading: '', lines }) };
      });
  const vi = chapters(doc.vi);
  const en = chapters(doc.en);
  const values = (b: Block) =>
    listItems(sectionOf(b, ['giá trị cốt lõi', 'core values', 'values'])).map((l) => {
      const i = l.indexOf(': ');
      return i > 0 ? { title: l.slice(0, i), text: l.slice(i + 2) } : { title: l, text: '' };
    });
  const vv = values(doc.vi);
  const ve = values(doc.en);
  return {
    title: biField(doc, 'Title'),
    heroImage: fileUrl(doc, field(doc, 'Photo')),
    /* Films (optional; drop an .mp4/.webm in content/about and name it in the header):
       Video / VideoMobile = opening; MaterialVideo, PhilosophyVideo, SpaceVideo = chapter backgrounds. */
    films: {
      origin: fileUrl(doc, field(doc, 'OriginVideo')),
      originMobile: fileUrl(doc, field(doc, 'OriginVideoMobile')),
      hero: fileUrl(doc, field(doc, 'Video')),
      heroMobile: fileUrl(doc, field(doc, 'VideoMobile')),
      material: fileUrl(doc, field(doc, 'MaterialVideo')),
      philosophy: fileUrl(doc, field(doc, 'PhilosophyVideo')),
      craft: fileUrl(doc, field(doc, 'CraftVideo')),
      space: fileUrl(doc, field(doc, 'SpaceVideo')),
    },
    chapters: Array.from({ length: Math.max(vi.length, en.length) }, (_, i): AboutChapter => {
      const a = vi[i];
      const e = en[i];
      const pics = (a?.pics.length ? a.pics : e?.pics) ?? [];
      return {
        eyebrow: bi(a?.eyebrow ?? '', e?.eyebrow || a?.eyebrow || ''),
        title: bi(a?.title ?? '', e?.title || a?.title || ''),
        text: bi(a?.text ?? '', e?.text || a?.text || ''),
        statement: bi(a?.statement ?? '', e?.statement || a?.statement || ''),
        images: pics.map(([file = ''], k) => {
          // captions: "file | VI | EN" (either half may be empty; EN falls back to VI)
          const cv = a?.pics[k]?.[1] ?? '';
          const ce = e?.pics[k]?.[2] || a?.pics[k]?.[2] || cv;
          return { file, src: fileUrl(doc, file), caption: bi(cv, ce) };
        }),
      };
    }),
    principles: Array.from({ length: Math.max(vv.length, ve.length) }, (_, i) => ({
      title: bi(vv[i]?.title ?? '', ve[i]?.title ?? ''),
      text: bi(vv[i]?.text ?? '', ve[i]?.text ?? ''),
    })),
  };
});

export const getSite = cache(async () => {
  const doc = readDoc('contact');
  if (!doc) return null;
  return {
    company: field(doc, 'Company') || 'VBamboo',
    email: field(doc, 'Email').split(',')[0]?.trim() ?? '',
    phone: field(doc, 'Tel') || field(doc, 'Phone'),
    address: splitBi(field(doc, 'Address')),
    instagram: url(field(doc, 'Instagram')),
    facebook: url(field(doc, 'Facebook')),
    linkedin: url(field(doc, 'LinkedIn')),
    footerNote: biField(doc, 'Footer'),
    showPrices: yes(field(doc, 'ShowPrices')),
  };
});

/* --------------------------------------------------------------------------
   Derived
   -------------------------------------------------------------------------- */
export const productName = (p: Pick<Product, 'name' | 'nameVi'>, locale: Locale) =>
  locale === 'vi' && p.nameVi ? p.nameVi : p.name;

/** Dimensions may be published when approved, or on preview builds (marked as unconfirmed). */
export const dimensionsState = (p: Product): 'approved' | 'sample' | 'hidden' => {
  const d = p.dimensions;
  if (!d || !(d.width || d.depth || d.height)) return 'hidden';
  if (d.approved) return 'approved';
  return IS_PRODUCTION ? 'hidden' : 'sample';
};

export type SearchItem = { kind: 'product' | 'collection'; slug: string; title: string; sub: string; image: string | null; terms: string };

export const getSearchIndex = cache(async (locale: Locale): Promise<SearchItem[]> => {
  const [products, collections] = await Promise.all([getProducts(), getCollections()]);
  const cName = new Map(collections.map((c) => [c.slug, c.name]));
  return [
    ...collections.map((c) => ({
      kind: 'collection' as const,
      slug: c.slug,
      title: c.name,
      sub: t(c.tagline, locale),
      image: c.heroImage,
      terms: [c.name, c.tagline.vi, c.tagline.en].join(' '),
    })),
    ...products.map((p) => ({
      kind: 'product' as const,
      slug: p.slug,
      title: productName(p, locale),
      sub: (p.collection && cName.get(p.collection)) || '',
      image: p.heroImage,
      terms: [p.name, p.nameVi, p.category, p.collection, p.typeLabel.vi, p.typeLabel.en, p.summary.vi, p.summary.en].join(' '),
    })),
  ];
});

export const toCard = (p: Product, locale: Locale, collections: Collection[]) => ({
  slug: p.slug,
  title: productName(p, locale),
  category: p.category,
  collection: p.collection,
  collectionName: collections.find((c) => c.slug === p.collection)?.name ?? null,
  typeLabel: t(p.typeLabel, locale),
  image: p.studioImage ?? p.heroImage,
  ...(p.studioImage ? { grounds: p.cardGrounds } : {}),
  imageStyle: p.studioImage ? ('photo' as const) : p.heroStyle,
  cutoutImage: p.studioImage ? null : p.cardCutout,
  hoverImage: p.cardImage && p.cardImage !== p.heroImage ? p.cardImage : null,
  hoverFocus: p.cardFocus,
  alt: t(p.heroAlt, locale) || productName(p, locale),
  hoverAlt: (locale === 'vi' ? `${productName(p, locale)} trong không gian` : `${productName(p, locale)} in situ`),
  sample: p.sample,
});

/* Showcase (top of the Products page) ------------------------------------------------------- */
type Measured = { src: string; thumb: string; w: number; h: number; alpha: boolean; base: number; left: number; right: number; shadow: boolean };
const measured = cache((): Record<string, Measured> => {
  try {
    return JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public', 'showcase', 'manifest.json'), 'utf8'));
  } catch {
    return {};
  }
});

/** A picture ready for the showcase. cutout: stands on the page; white: white ground melted into it; photo: a photograph. */
export type ShowcasePicture = {
  src: string;
  thumb: string;
  kind: 'cutout' | 'white' | 'photo';
  w: number;
  h: number;
  /** Where the piece itself ends in the picture (0–1): its feet, left and right edge. */
  base: number;
  left: number;
  right: number;
  /** The cut-out already carries its floor shadow. */
  shadow: boolean;
  focus: string;
};

function picture(url: string | null, studio: boolean, crop?: { ratio: number; focus: string }): ShowcasePicture | null {
  if (!url) return null;
  const m = measured()[decodeURIComponent(url)];
  if (!m) return { src: url, thumb: url, kind: studio ? (/\.jpe?g$/i.test(url) ? 'white' : 'cutout') : 'photo', w: 1000, h: 1000, base: 1, left: 0, right: 1, shadow: true, focus: '50% 50%' };
  const kind = m.alpha ? 'cutout' : studio ? 'white' : 'photo';
  const box = crop && kind === 'photo' ? { w: Math.min(m.w, Math.round(m.h * crop.ratio)), h: m.h } : { w: m.w, h: m.h };
  return { src: m.src, thumb: m.thumb, kind, ...box, base: m.base, left: m.left, right: m.right, shadow: m.shadow || !m.alpha, focus: crop?.focus ?? '50% 50%' };
}

/** Previews only: where the notes of a piece will stand, until its SpinNote lines are written (12 steps of the tilt). */
const placeholderNotes = (locale: Locale) =>
  ([
    { from: 0, to: 5, x: 62, y: 30, side: 'right' },
    { from: 6, to: 11, x: 38, y: 58, side: 'left' },
  ] as const).map((s, i) => ({ ...s, side: s.side as 'left' | 'right', text: locale === 'vi' ? `Chi tiết 0${i + 1} (điền nội dung)` : `Detail 0${i + 1} (to be written)` }));

/** Everything the showcase needs about one piece, in one language. Same source and order as the grid. */
export const toShowcase = (p: Product, locale: Locale, collections: Collection[], showPrices: boolean) => {
  // A full turntable shows its own first frame, so nothing jumps when it starts to turn.
  const turntable = p.spin.frames.length >= 12 ? picture(p.spin.frames[p.spin.start], true) : null;
  const main =
    turntable ??
    picture(p.showcase.cutout, true) ?? picture(p.galleryCard.image ?? p.cardImage ?? p.heroImage, false, { ratio: 4 / 5, focus: p.galleryCard.focus });
  const d = p.dimensions;
  const colour = new Map(p.upholstery.map((o) => [o.key, o.swatchColor]));
  const variants =
    p.editions.length > 1
      ? p.editions.map((e) => {
          const own = p.showcase.editionCutouts[e.key];
          const isMain = p.showcase.edition === e.key;
          return {
            key: e.key,
            name: t(e.name, locale),
            colour: colour.get(e.key) || null,
            /** null = the piece as it stands in the showcase */
            picture: own ? picture(own, true) : isMain ? null : picture(e.image, e.cutout),
          };
        })
      : [];
  const paragraphs = [t(p.summary, locale), ...t(p.story, locale).split(/\n{2,}/)].map((s) => s.trim()).filter(Boolean).slice(0, 3);
  const story = paragraphs.length ? paragraphs : p.features.map((f) => t(f, locale)).filter(Boolean).slice(0, 4);
  return {
    slug: p.slug,
    title: productName(p, locale),
    code: p.code,
    category: p.category,
    collection: collections.find((c) => c.slug === p.collection)?.name ?? '',
    type: t(p.typeLabel, locale) || (CATEGORIES.find((c) => c.slug === p.category)?.[locale] ?? ''),
    /** W × D × H, only once approved. */
    size: d.approved && d.width && d.depth && d.height ? [d.width, d.depth, d.height] : null,
    materials: p.materials.map((m) => t(m.value, locale)).filter(Boolean).slice(0, 2),
    price: showPrices && p.prices.approved ? (locale === 'vi' ? p.prices.vnd && `${p.prices.vnd.toLocaleString('vi-VN')} ₫` : p.prices.usd && `US$${p.prices.usd.toLocaleString('en-US')}`) || '' : '',
    /** Two or three short paragraphs, from the product's own text; without any, its listed design features. */
    story,
    /** Previews only: the description still has to be written. */
    storyMissing: !story.length && !IS_PRODUCTION,
    frames: p.spin.frames,
    startFrame: p.spin.start,
    hotspots: p.spinNotes.length
      ? p.spinNotes.map((s) => ({ ...s, text: t(s.text, locale) }))
      : IS_PRODUCTION
        ? []
        : placeholderNotes(locale),
    picture: main,
    defaultVariant: variants.some((v) => v.key === p.showcase.edition) ? p.showcase.edition : null,
    variants,
    model: p.model ? { src: p.model.src, poster: p.model.poster } : null,
    notes: p.modelNotes.map((n) => ({ position: n.position, normal: n.normal, text: t(n.text, locale) })),
  };
};
export type ShowcaseProduct = ReturnType<typeof toShowcase>;

/** Categories that currently have at least one visible product, in menu order. */
export const getCategoriesInUse = cache(async () => new Set((await getProducts()).map((p) => p.category)));

/** A project as a card, in one language. */
export const toProjectCard = (p: Project, locale: Locale, labels: { types: Record<string, string>; pieces: (n: number) => string; placeholder: string }) => ({
  slug: p.slug,
  name: t(p.name, locale),
  type: p.type,
  typeLabel: labels.types[p.type] ?? p.type,
  location: t(p.location, locale),
  year: p.year,
  intro: t(p.intro, locale),
  pieces: p.pieces ? labels.pieces(p.pieces) : '',
  image: p.hero,
  focus: p.heroFocus,
  placeholder: p.placeholder,
  placeholderLabel: labels.placeholder,
  sample: p.sample,
});
