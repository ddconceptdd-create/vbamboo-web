// Makes a charcoal-on-transparent copy of every product drawing (drawing-01.webp →
// drawing-01-line.webp) for the "Size & drawings" section: dark lines stay, white fills and
// light grounds become transparent, so the drawing sits on the page's ivory without a box.
// Runs before dev/build (from sync-content.mjs); only redraws files that changed.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const products = path.join(root, 'content', 'products');
const INK = [43, 42, 38]; // charcoal

export default async function drawingsToLine() {
  let sharp;
  try {
    sharp = (await import('sharp')).default;
  } catch {
    console.warn('drawings: sharp is not installed, line drawings not updated');
    return;
  }
  let made = 0;
  for (const dir of fs.readdirSync(products, { withFileTypes: true })) {
    if (!dir.isDirectory() || dir.name.startsWith('_') || dir.name.startsWith('.')) continue;
    const folder = path.join(products, dir.name);
    const sources = fs.readdirSync(folder).filter((n) => /^drawing.*\.(webp|png|jpe?g)$/i.test(n) && !/-line\.webp$/i.test(n));
    const target = (n) => path.join(folder, n.replace(/\.[a-z0-9]+$/i, '') + '-line.webp');
    const stale = sources.some((n) => !fs.existsSync(target(n)) || fs.statSync(target(n)).mtimeMs < fs.statSync(path.join(folder, n)).mtimeMs);
    if (!sources.length || (!stale && !process.env.FORCE_DRAWINGS)) continue;

    // 1. Lines: darkness × coverage becomes ink; white fills and light grounds become clear.
    const lines = [];
    for (const n of sources) {
      const { data, info } = await sharp(path.join(folder, n)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      let x0 = info.width, y0 = info.height, x1 = -1, y1 = -1;
      for (let i = 0, p = 0; i < data.length; i += 4, p++) {
        const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        const a = Math.min(255, Math.round((data[i + 3] / 255) * (1 - lum / 255) * 255 * 1.15));
        data[i] = INK[0];
        data[i + 1] = INK[1];
        data[i + 2] = INK[2];
        data[i + 3] = a;
        if (a > 24) {
          const x = p % info.width, y = (p / info.width) | 0;
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
      }
      lines.push({ n, data, info, box: x1 < 0 ? null : { x0, y0, x1, y1 } });
    }
    // 2. Crop the empty margins. Drawings of one size (one set) share one crop, so they
    //    keep a common scale and ground line; others are cropped alone.
    const groups = new Map();
    for (const l of lines) {
      const k = `${l.info.width}x${l.info.height}`;
      const g = groups.get(k) ?? groups.set(k, []).get(k);
      g.push(l);
    }
    for (const g of groups.values()) {
      const boxes = g.map((l) => l.box).filter(Boolean);
      const { width: W, height: H } = g[0].info;
      const u = boxes.length
        ? { x0: Math.min(...boxes.map((b) => b.x0)), y0: Math.min(...boxes.map((b) => b.y0)), x1: Math.max(...boxes.map((b) => b.x1)), y1: Math.max(...boxes.map((b) => b.y1)) }
        : { x0: 0, y0: 0, x1: W - 1, y1: H - 1 };
      const pad = Math.round(Math.max(u.x1 - u.x0, u.y1 - u.y0) * 0.03);
      const left = Math.max(0, u.x0 - pad), top = Math.max(0, u.y0 - pad);
      const width = Math.min(W, u.x1 + pad + 1) - left, height = Math.min(H, u.y1 + pad + 1) - top;
      for (const l of g) {
        await sharp(l.data, { raw: { width: W, height: H, channels: 4 } })
          .extract({ left, top, width, height })
          .webp({ quality: 90, alphaQuality: 100 })
          .toFile(target(l.n));
        made++;
      }
    }
  }
  if (made) console.log(`drawings: ${made} line drawing(s) made`);
}

if (import.meta.url === `file://${process.argv[1]}`) await drawingsToLine();
