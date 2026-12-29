// Pictures for the product showcase (top of the Products page): each cut-out is trimmed to the
// piece itself (its pixels are not changed), saved as WebP with a small thumbnail, and measured,
// so the page knows its true proportions and where its feet stand. Nothing here is listed by hand:
// it reads the same info.txt lines as the website. Runs from sync-content.mjs; unchanged files are kept.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const products = path.join(root, 'content', 'products');
const out = path.join(root, 'public', 'showcase');
const VERSION = 2; // raise to redraw everything

export default async function showcaseAssets() {
  let sharp;
  try {
    sharp = (await import('sharp')).default;
  } catch {
    console.warn('showcase: sharp is not installed, the original photos are used');
    return;
  }
  const file = path.join(out, 'manifest.json');
  let old = {};
  try {
    old = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    // first run
  }
  const next = {};
  let made = 0;

  for (const dir of fs.readdirSync(products, { withFileTypes: true })) {
    if (!dir.isDirectory() || /^[_.]/.test(dir.name)) continue;
    const folder = path.join(products, dir.name);
    const info = path.join(folder, 'info.txt');
    if (!fs.existsSync(info)) continue;
    const names = new Set(fs.readdirSync(folder).filter((f) => !/^edition-.*-room\./i.test(f) && /^(silhouette|cutout|edition|spin)[\w-]*\.(webp|png|jpe?g)$/i.test(f)));
    for (const line of fs.readFileSync(info, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^(Photo|CardCutout|CardPhoto|GalleryPhoto|Edition)\s*:\s*(.+)$/i);
      if (!m) continue;
      const c = m[2].split('|').map((x) => x.trim());
      const f = /^edition$/i.test(m[1]) ? c[3] : c[0];
      if (f && /\.(webp|png|jpe?g)$/i.test(f) && fs.existsSync(path.join(folder, f))) names.add(f);
    }
    for (const name of names) {
      const src = path.join(folder, name);
      const key = `/content/products/${dir.name}/${name}`;
      const st = fs.statSync(src);
      const stamp = `${VERSION}:${st.size}:${Math.round(st.mtimeMs)}`;
      const base = name.replace(/\.([a-z]+)$/i, (_, e) => `-${e.toLowerCase()}`);
      const dest = path.join(out, dir.name);
      const big = path.join(dest, `${base}.webp`);
      const small = path.join(dest, `${base}-thumb.webp`);
      if (old[key]?.stamp === stamp && fs.existsSync(big) && fs.existsSync(small)) {
        next[key] = old[key];
        continue;
      }
      fs.mkdirSync(dest, { recursive: true });
      const { data, info: i } = await sharp(src).rotate().ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      // "any": every visible pixel, baked shadow included. "solid": the piece itself.
      const box = (min) => {
        let x0 = i.width, y0 = i.height, x1 = -1, y1 = -1;
        for (let y = 0; y < i.height; y++)
          for (let x = 0; x < i.width; x++)
            if (data[(y * i.width + x) * 4 + 3] > min) {
              if (x < x0) x0 = x;
              if (x > x1) x1 = x;
              if (y < y0) y0 = y;
              if (y > y1) y1 = y;
            }
        return x1 < 0 ? { x0: 0, y0: 0, x1: i.width - 1, y1: i.height - 1 } : { x0, y0, x1, y1 };
      };
      // Turntable frames share one canvas: never trimmed one by one, only measured.
      const spin = /^spin/i.test(name);
      const any = spin ? { x0: 0, y0: 0, x1: i.width - 1, y1: i.height - 1 } : box(6);
      const solid = box(190);
      const w = any.x1 - any.x0 + 1;
      const h = any.y1 - any.y0 + 1;
      let alpha = false;
      for (let k = 3; k < data.length && !alpha; k += 4) alpha = data[k] < 250;
      // Does the cut-out already carry its floor shadow (a soft area low in the picture)?
      let soft = 0;
      for (let y = Math.round(any.y1 - h * 0.22); y <= any.y1; y++)
        for (let x = any.x0; x <= any.x1; x++) {
          const a = data[(y * i.width + x) * 4 + 3];
          if (a > 8 && a < 130) soft++;
        }
      // A cut-out often keeps the studio's pale floor shadow around its feet: invisible on ivory, a white
      // smudge on the dark showcase. In the lower part of the picture, see-through pale pixels become a
      // soft dark shadow instead. Solid pixels (the piece itself) are left exactly as they are.
      if (alpha && !spin) {
        const from = any.y0 + Math.round(h * 0.55);
        for (let y = from; y <= any.y1; y++)
          for (let x = any.x0; x <= any.x1; x++) {
            const k = (y * i.width + x) * 4;
            const a = data[k + 3];
            if (a === 0 || a > 235) continue;
            const lum = 0.299 * data[k] + 0.587 * data[k + 1] + 0.114 * data[k + 2];
            if (lum < 110) continue;
            // the lighter the smudge, the fainter the shadow it becomes
            data[k] = 24;
            data[k + 1] = 28;
            data[k + 2] = 20;
            data[k + 3] = Math.round(a * (0.35 + 0.35 * (1 - lum / 255)));
          }
      }
      const buf = await sharp(data, { raw: { width: i.width, height: i.height, channels: 4 } })
        .extract({ left: any.x0, top: any.y0, width: w, height: h })
        .png()
        .toBuffer();
      await sharp(buf).resize(1500, 1500, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 86, alphaQuality: 92 }).toFile(big);
      await sharp(buf).resize(144, 128, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toFile(small);
      const url = `/showcase/${encodeURIComponent(dir.name)}/${encodeURIComponent(base)}`;
      next[key] = {
        stamp,
        src: `${url}.webp`,
        thumb: `${url}-thumb.webp`,
        w,
        h,
        alpha,
        base: +((solid.y1 + 1 - any.y0) / h).toFixed(4),
        left: +((solid.x0 - any.x0) / w).toFixed(4),
        right: +((solid.x1 + 1 - any.x0) / w).toFixed(4),
        shadow: soft > w * h * 0.22 * 0.1,
      };
      made++;
    }
  }
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(next, null, 1) + '\n');
  console.log(`showcase: ${Object.keys(next).length} pictures ready (${made} new)`);
}
