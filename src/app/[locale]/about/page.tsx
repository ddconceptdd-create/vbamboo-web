import type { Metadata } from 'next';
import Link from 'next/link';
import Media from '@/components/Media';
import AboutCinematicHero from '@/components/about/AboutCinematicHero';
import BambooValues from '@/components/about/BambooValues';
import LivingBambooVideo from '@/components/about/LivingBambooVideo';
import { PICKS } from '@/components/about/chapters';
import { getDict, t, type Locale } from '@/i18n';
import { getAbout, type AboutChapter } from '@/lib/content';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: getDict(locale).nav.about };
}

/*
 * About, a still editorial page (no drifting, no fog, no falling leaves):
 *   00 Opening    living-forest film, one screen
 *   01 Origin     text beside one portrait picture
 *   02 Material   a wide strip, then text and two small pictures
 *   03 Philosophy a pause on the green ground
 *   04 Craft      quotes, then a still grid of pictures
 *   05 Design     sketch beside the piece, then three more
 *   06 Space      one full-screen picture, words in the lower left
 *   07 Vision     manifesto, values and the way to the collections
 * Words, pictures and films come from content/about/info.txt. Styles: src/styles/about-calm.css.
 */
export default async function AboutPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  const vi = locale === 'vi';
  const a = await getAbout();
  const ch = a?.chapters ?? [];
  const films = a?.films;
  const blur = a?.heroImage ?? null;

  const tx = (v: Parameters<typeof t>[0]) => t(v, locale);
  const paras = (c?: AboutChapter) =>
    tx(c?.text)
      .split(/\n\s*\n/)
      .map((s) => s.trim())
      .filter(Boolean);
  const label = (c?: AboutChapter) => tx(c?.eyebrow) || tx(c?.title);
  const pic = (c: AboutChapter | undefined, i: number) => c?.images[i];
  const alt = (c: AboutChapter | undefined, i: number) => tx(pic(c, i)?.caption) || tx(c?.title);

  const [origin, material, philosophy, craft, design, space, vision] = ch;

  const control = {
    play: vi ? 'Phát video nền' : 'Play background film',
    pause: vi ? 'Tạm dừng video nền' : 'Pause background film',
  };

  const chapterLabel = (n: string, c: AboutChapter) => (
    <p className="abt-label">
      {n}
      <span aria-hidden="true"> — </span>
      {label(c)}
    </p>
  );

  const body = (c: AboutChapter) => {
    const items = paras(c);
    if (!items.length) return null;
    return (
      <div className="abt-body">
        {items.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
    );
  };

  const intro = (n: string, c: AboutChapter) => (
    <div className="abt-intro">
      {chapterLabel(n, c)}
      <h2 id={`ch-${n}`} className="abt-title">
        {tx(c.title)}
      </h2>
      {body(c)}
    </div>
  );

  const photo = (c: AboutChapter | undefined, i: number, ratio: string | undefined, sizes: string, contain = false) => {
    const im = pic(c, i);
    return im?.src ? (
      <Media src={im.src} alt={alt(c, i)} ratio={ratio} sizes={sizes} contain={contain} />
    ) : (
      <div className="abt-missing" style={{ aspectRatio: ratio }} aria-hidden="true">
        {blur && <Media src={blur} alt="" sizes="160px" className="abt-missing__blur" />}
      </div>
    );
  };

  const cap = (c: AboutChapter | undefined, i: number) => {
    const caption = tx(pic(c, i)?.caption);
    return caption ? <figcaption className="abt-caption">{caption}</figcaption> : null;
  };

  const halfSizes = '(min-width: 960px) 48vw, 100vw';
  const thirdSizes = '(min-width: 960px) 33vw, 100vw';
  const craftSizes = '(min-width: 960px) 33vw, 50vw';
  const nodeSizes = '(min-width: 960px) 24vw, 50vw';

  return (
    <div className="abt-page">
      {/* 00 — Opening */}
      <AboutCinematicHero
        poster={a?.heroImage ?? null}
        film={films?.hero ?? null}
        filmMobile={films?.heroMobile ?? null}
        name="VBAMBOO"
        slogan={tx(a?.title)}
        target="origin"
        scrollLabel={d.product.scrollDown}
        playLabel={control.play}
        pauseLabel={control.pause}
      />

      {/* 01 — Origin */}
      {origin && (
        <section id="origin" className="abt-origin" aria-labelledby="ch-01">
          <div className="container abt-split">
            {intro('01', origin)}
            <figure className="abt-origin__figure">
              {films?.origin ? (
                <div className="abt-frame abt-frame--portrait">
                  <LivingBambooVideo
                    src={films.origin}
                    mobileSrc={films.originMobile}
                    poster={pic(origin, PICKS.origin.shoot)?.src ?? blur}
                    sizes={halfSizes}
                    control={control}
                  />
                </div>
              ) : (
                photo(origin, PICKS.origin.shoot, '4 / 5', halfSizes)
              )}
              {cap(origin, PICKS.origin.shoot)}
            </figure>
          </div>
        </section>
      )}

      {/* 02 — Material */}
      {material && (
        <section id="material" className="abt-material" aria-labelledby="ch-02">
          <figure className="abt-material__strip">
            {films?.material ? (
              <div className="abt-frame abt-frame--wide">
                <LivingBambooVideo
                  src={films.material}
                  poster={pic(material, PICKS.material.strip)?.src ?? blur}
                  sizes="100vw"
                  control={control}
                />
              </div>
            ) : (
              photo(material, PICKS.material.strip, '21 / 9', '100vw')
            )}
            {tx(pic(material, PICKS.material.strip)?.caption) && (
              <figcaption className="container abt-caption">{tx(pic(material, PICKS.material.strip)?.caption)}</figcaption>
            )}
          </figure>
          <div className="container abt-split abt-material__content">
            {intro('02', material)}
            <div className="abt-material__pair">
              <figure>
                {photo(material, PICKS.material.nodeA, '1 / 1', nodeSizes)}
                {cap(material, PICKS.material.nodeA)}
              </figure>
              <figure>
                {photo(material, PICKS.material.nodeB, '4 / 5', nodeSizes)}
                {cap(material, PICKS.material.nodeB)}
              </figure>
            </div>
          </div>
        </section>
      )}

      {/* 03 — Philosophy */}
      {philosophy && (
        <section id="philosophy" className="abt-philosophy" aria-labelledby="ch-03" data-dark="">
          {films?.philosophy && (
            <div className="abt-philosophy__film">
              <LivingBambooVideo src={films.philosophy} poster={null} sizes="100vw" control={control} />
            </div>
          )}
          <div className="container abt-philosophy__inner">
            <div className="abt-philosophy__content">
              {chapterLabel('03', philosophy)}
              <h2 id="ch-03" className="abt-statement">
                {tx(philosophy.statement) || tx(philosophy.title)}
              </h2>
              {tx(philosophy.statement) && tx(philosophy.title) && <p className="abt-philosophy__subtitle">{tx(philosophy.title)}</p>}
              {body(philosophy)}
            </div>
          </div>
        </section>
      )}

      {/* 04 — Craft */}
      {craft && (
        <section id="craft" className="abt-craft" aria-labelledby="ch-04">
          <div className="container">
            {intro('04', craft)}
            {films?.craft && (
              <div className="abt-frame abt-frame--landscape abt-craft__film">
                <LivingBambooVideo src={films.craft} poster={pic(craft, 0)?.src ?? blur} sizes="100vw" control={control} />
              </div>
            )}
            {craft.images.length > 0 && (
              <div className="abt-craft__grid">
                {craft.images.slice(0, 9).map((im, i) => (
                  <figure key={`${im.src ?? 'missing'}-${i}`}>
                    {photo(craft, i, '4 / 5', craftSizes)}
                    {cap(craft, i)}
                  </figure>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 05 — Design */}
      {design && (
        <section id="design" className="abt-design" aria-labelledby="ch-05">
          <div className="container">
            {intro('05', design)}
            <div className="abt-design__pair">
              {[
                { i: PICKS.design.sketch, tag: vi ? 'Ký họa' : 'Sketch', contain: true },
                { i: PICKS.design.photo, tag: vi ? 'Sản phẩm' : 'The piece', contain: false },
              ].map(({ i, tag, contain }) => (
                <figure key={tag}>
                  {photo(design, i, '4 / 5', halfSizes, contain)}
                  <figcaption className="abt-design__caption">
                    <span className="abt-design__tag">{tag}</span>
                    {tx(pic(design, i)?.caption) && <span className="abt-caption">{tx(pic(design, i)?.caption)}</span>}
                  </figcaption>
                </figure>
              ))}
            </div>
            <div className="abt-design__more">
              <figure>
                {photo(design, PICKS.design.sketch2, '4 / 5', thirdSizes, true)}
                {cap(design, PICKS.design.sketch2)}
              </figure>
              <figure>
                {photo(design, PICKS.design.photo2, '4 / 5', thirdSizes)}
                {cap(design, PICKS.design.photo2)}
              </figure>
              <figure>
                {photo(design, PICKS.design.detail, '4 / 5', thirdSizes)}
                {cap(design, PICKS.design.detail)}
              </figure>
            </div>
          </div>
        </section>
      )}

      {/* 06 — Space */}
      {space && (
        <section id="space" className="abt-space" aria-labelledby="ch-06" data-dark="" data-header-over="">
          <div className="abt-space__media">
            {films?.space ? (
              <LivingBambooVideo src={films.space} poster={pic(space, 0)?.src ?? blur} sizes="100vw" control={control} />
            ) : (
              photo(space, 0, undefined, '100vw')
            )}
          </div>
          <div className="abt-space__shade" aria-hidden="true" />
          <div className="container abt-space__inner">{intro('06', space)}</div>
        </section>
      )}

      {/* 07 — Vision */}
      {vision && (
        <section id="vision" className="abt-vision" aria-labelledby="ch-07">
          <div className="container">
            {intro('07', vision)}
            {a && a.principles.length > 0 && (
              <div className="abt-values">
                <BambooValues heading={d.common.values} items={a.principles.map((p) => ({ title: tx(p.title), text: tx(p.text) }))} />
              </div>
            )}
            <div className="abt-cta">
              <Link href={`/${locale}/collections`} className="btn btn--ghost">
                {d.home.exploreCollections}
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
