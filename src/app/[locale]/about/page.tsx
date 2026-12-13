import type { Metadata } from 'next';
import Link from 'next/link';
import AboutCinematicHero from '@/components/about/AboutCinematicHero';
import AboutScrollStory from '@/components/about/AboutScrollStory';
import BambooValues from '@/components/about/BambooValues';
import LivingBambooVideo from '@/components/about/LivingBambooVideo';
import { getDict, t, type Locale } from '@/i18n';
import { getAbout, type AboutChapter } from '@/lib/content';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: getDict(locale).nav.about };
}

/*
 * About as one scroll story (AboutScrollStory, styles in src/styles/about-story.css):
 *   opening the living-forest film with the name and slogan, one screen (kept from the earlier page)
 *   split   left half holds a still picture, right half scrolls the chapters on light and dark grounds
 *   finale  two halves of one picture meet in a full-screen frame (the Space chapter)
 *   closing core values and the way to the collections over a blurred bamboo film
 * Words and pictures come from content/about/info.txt; the numbers below pick which listed picture goes where.
 */
const STORY = [
  { key: 'origin', tone: 'light', still: 0, gallery: [] },
  { key: 'material', tone: 'dark', still: 0, gallery: [1, 4] },
  { key: 'philosophy', tone: 'light', still: null, gallery: [] },
  { key: 'craft', tone: 'dark', still: 0, gallery: [1, 2, 3] },
  { key: 'design', tone: 'light', still: 0, gallery: [1, 2, 4] },
  { key: 'vision', tone: 'dark', still: null, gallery: [] },
] as const;

export default async function AboutPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  const a = await getAbout();
  const tx = (v: Parameters<typeof t>[0]) => t(v, locale);
  const [origin, material, philosophy, craft, design, space, vision] = a?.chapters ?? [];
  const byKey: Record<string, AboutChapter | undefined> = { origin, material, philosophy, craft, design, vision };

  const paras = (c?: AboutChapter) =>
    tx(c?.text)
      .split(/\n\s*\n/)
      .map((s) => s.trim())
      .filter(Boolean);
  const pic = (c: AboutChapter | undefined, i: number | null) => {
    const im = i === null ? undefined : c?.images[i];
    return im?.src ? { src: im.src, alt: tx(im.caption) || tx(c?.title), caption: tx(im.caption) || undefined } : null;
  };

  const blocks = STORY.flatMap((s, n) => {
    const c = byKey[s.key];
    if (!c) return [];
    const num = String(n + 1).padStart(2, '0');
    return [
      {
        id: s.key,
        num,
        label: tx(c.eyebrow) || tx(c.title),
        title: tx(c.title),
        statement: tx(c.statement) || undefined,
        paragraphs: paras(c),
        tone: s.tone,
        // the Vision chapter has no picture of its own: it keeps a craft-village scene
        still: s.key === 'vision' ? pic(craft, 7) : pic(c, s.still),
        gallery: s.gallery.map((i) => pic(c, i)).filter((p) => p !== null),
      },
    ];
  });

  const spaceText = paras(space);
  const films = a?.films;
  const vi = locale === 'vi';

  return (
    <div className="st-page">
      <AboutCinematicHero
        poster={a?.heroImage ?? null}
        film={films?.hero ?? null}
        filmMobile={films?.heroMobile ?? null}
        name="VBAMBOO"
        slogan={tx(a?.title)}
        target={blocks[0]?.id ?? 'origin'}
        scrollLabel={d.product.scrollDown}
        playLabel={vi ? 'Phát video nền' : 'Play background film'}
        pauseLabel={vi ? 'Tạm dừng video nền' : 'Pause background film'}
      />

      <AboutScrollStory
        blocks={blocks}
        finale={{
          src: pic(space, 0)?.src ?? a?.heroImage ?? null,
          alt: pic(space, 0)?.alt ?? '',
          title: tx(space?.title),
          text: spaceText[0] ?? '',
        }}
      >
        {/* Closing: core values and the way to the collections over a blurred bamboo film */}
        <section className="st-closing" data-dark="">
          <div className="st-closing__film" aria-hidden="true">
            <LivingBambooVideo src={films?.material ?? films?.philosophy ?? null} poster={pic(material, 0)?.src ?? a?.heroImage ?? null} sizes="100vw" />
          </div>
          <div className="st-closing__shade" aria-hidden="true" />
          <div className="container st-closing__inner">
            {a && a.principles.length > 0 && (
              <div className="st-values">
                <BambooValues heading={d.common.values} items={a.principles.map((p) => ({ title: tx(p.title), text: tx(p.text) }))} />
              </div>
            )}
            <div className="st-cta">
              <Link href={`/${locale}/collections`} className="btn btn--ghost">
                {d.home.exploreCollections}
              </Link>
            </div>
          </div>
        </section>
      </AboutScrollStory>
    </div>
  );
}
