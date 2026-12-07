import type { Metadata } from 'next';
import type { CSSProperties } from 'react';
import Image from 'next/image';
import Media from '@/components/Media';
import AboutCinematicHero from '@/components/about/AboutCinematicHero';
import BotanicalLineDrawing from '@/components/about/BotanicalLineDrawing';
import BambooValues from '@/components/about/BambooValues';
import ChapterExit from '@/components/about/ChapterExit';
import ChapterProgressIndicator from '@/components/about/ChapterProgressIndicator';
import EditorialImageReveal from '@/components/about/EditorialImageReveal';
import EditorialStoryChapter from '@/components/about/EditorialStoryChapter';
import FocusText from '@/components/about/FocusText';
import FogDissolveTransition from '@/components/about/FogDissolveTransition';
import LivingBambooVideo from '@/components/about/LivingBambooVideo';
import SketchToReality from '@/components/about/SketchToReality';
import SpaceFrame from '@/components/about/SpaceFrame';
import TransitionLink from '@/components/about/TransitionLink';
import { CHAPTERS, PICKS } from '@/components/about/chapters';
import JourneyPath from '@/components/story/JourneyPath';
import ParallaxScope from '@/components/story/ParallaxScope';
import ScrollTextReveal from '@/components/story/ScrollTextReveal';
import { getDict, t, type Locale } from '@/i18n';
import { getAbout, type AboutChapter } from '@/lib/content';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: getDict(locale).nav.about };
}

/*
 * About, seven chapters on a documentary rhythm (light / dark, dense / empty, picture / type):
 *   01 Origin     centred type, oversized B, bamboo line drawing
 *   02 Material   horizontal strip, title overlapping its edge
 *   03 Philosophy dark rest: one sentence, oversized V (optional misty film)
 *   04 Craft      floating collage, oversized C
 *   05 Design     Sketch to Reality (sticky stage inside the section only)
 *   06 Space      full-bleed architecture (optional film)
 *   07 Vision     back on ivory: manifesto and the way to the collections
 * Words, pictures and films come from content/about/info.txt; layout and motion live in
 * src/components/about. The opening is a living-forest film (poster when none is supplied).
 */
export default async function AboutPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  const vi = locale === 'vi';
  const a = await getAbout();
  const ch = a?.chapters ?? [];
  const tx = (v: Parameters<typeof t>[0]) => t(v, locale);
  const paras = (c?: AboutChapter) =>
    tx(c?.text)
      .split(/\n\s*\n/)
      .map((s) => s.trim())
      .filter(Boolean);
  const label = (c?: AboutChapter) => tx(c?.eyebrow) || tx(c?.title);
  const rise = (i: number): CSSProperties => ({ '--d': `${i * 120}ms` }) as CSSProperties;
  const blur = a?.heroImage ?? null;
  const films = a?.films;
  const pic = (c: AboutChapter | undefined, i: number) => c?.images[i];
  const alt = (c: AboutChapter | undefined, i: number) => tx(pic(c, i)?.caption) || tx(c?.title);

  const [origin, material, philosophy, craft, design, space, vision] = ch;
  const [C1, C2, C3, C4, C5, C6, C7] = CHAPTERS;

  const stops = ch.map((c, i) => ({ id: CHAPTERS[i]?.key ?? `ch${i}`, label: label(c) })).slice(0, CHAPTERS.length);

  const title = (n: string, text: string, className = '') => (
    <ScrollTextReveal as="h2" id={`ch-${n}`} text={text} className={`ab-title ${className}`} delay={120} />
  );
  const body = (items: string[], start = 1, className = '') => (
    <div className={`ab-body ${className}`}>
      {items.map((p, i) => (
        <p key={i} data-reveal="rise" style={rise(i + start)}>
          <FocusText text={p} />
        </p>
      ))}
    </div>
  );
  const photo = (c: AboutChapter | undefined, i: number, ratio: string, sizes: string, contain?: boolean) => {
    const im = pic(c, i);
    return im?.src ? (
      <Media src={im.src} alt={alt(c, i)} ratio={ratio} sizes={sizes} contain={contain} />
    ) : (
      <div className="ab-missing" style={{ aspectRatio: ratio }} aria-hidden="true">
        {blur && <Media src={blur} alt="" sizes="160px" className="ab-missing__blur" />}
      </div>
    );
  };
  const cap = (c: AboutChapter | undefined, i: number) => (tx(pic(c, i)?.caption) ? <figcaption className="ab-cap">{tx(pic(c, i)?.caption)}</figcaption> : null);

  // A field of memories: x = left edge and w = width (% of the field), y = top in "units" (1 unit = 1% of the width).
  const MEMORY_H = 150;
  type Spot = { x: number; y: number; w: number; ratio: string; depth: number; from: 'left' | 'right' | 'bottom' };
  const craftSpots: Spot[] = [
    { x: 38, y: 0, w: 21, ratio: '4 / 5', depth: 36, from: 'bottom' }, // weaving
    { x: 66, y: 8, w: 19, ratio: '3 / 4', depth: 60, from: 'right' }, // hands
    { x: 2, y: 40, w: 30, ratio: '16 / 9', depth: 30, from: 'left' }, // poles
    { x: 44, y: 33, w: 17, ratio: '1 / 1', depth: 54, from: 'bottom' }, // finishing
    { x: 70, y: 43, w: 22, ratio: '4 / 5', depth: 40, from: 'right' }, // portrait
    { x: 6, y: 66, w: 24, ratio: '3 / 2', depth: 56, from: 'left' }, // fishtrap village
    { x: 36, y: 57, w: 28, ratio: '3 / 2', depth: 34, from: 'bottom' }, // elder and traps
    { x: 68, y: 78, w: 24, ratio: '3 / 2', depth: 62, from: 'right' }, // bridge, dusk
    { x: 34, y: 84, w: 16, ratio: '2 / 3', depth: 44, from: 'bottom' }, // her hands
    { x: 4, y: 100, w: 24, ratio: '4 / 3', depth: 32, from: 'left' }, // Hanoi workshop
    { x: 54, y: 106, w: 28, ratio: '3 / 2', depth: 58, from: 'right' }, // evening by the river
    { x: 18, y: 124, w: 26, ratio: '3 / 2', depth: 38, from: 'bottom' }, // traps in the sun
  ];

  return (
    <div className="about ab page-enter">
      <FogDissolveTransition
        hero={
          <AboutCinematicHero
            poster={a?.heroImage ?? null}
            film={films?.hero ?? null}
            filmMobile={films?.heroMobile ?? null}
            name="VBAMBOO"
            slogan={tx(a?.title)}
            target="origin"
            scrollLabel={d.product.scrollDown}
            playLabel={vi ? 'Phát video nền' : 'Play background film'}
            pauseLabel={vi ? 'Tạm dừng video nền' : 'Pause background film'}
          />
        }
      >
        <ChapterProgressIndicator stops={stops} label={vi ? 'Các chương' : 'Chapters'} />
        <ChapterExit />
        <ParallaxScope className="story ab-story">
          <JourneyPath />

          {/* 01 — Origin: centred, a lot of air; B behind, bamboo drawn in line, one small photograph */}
          {origin && (
            <EditorialStoryChapter index={1} cfg={C1} label={label(origin)} title={tx(origin.title)} className="ab-ch--wash">
              <div className="ab-grid container ab-origin">
                <div className="ab-origin__text">
                  {title("01", tx(origin.title))}
                  {body(paras(origin), 2)}
                </div>
                <div className="ab-origin__art" data-depth="44">
                  <BotanicalLineDrawing />
                </div>
                <figure className="ab-origin__photo" data-depth="36">
                  <EditorialImageReveal from="bottom" delay={200}>
                    {photo(origin, PICKS.origin.shoot, "4 / 5", "(min-width: 1024px) 24vw, 56vw")}
                  </EditorialImageReveal>
                  {cap(origin, PICKS.origin.shoot)}
                </figure>
                {films?.origin && (
                  <figure className="ab-origin__film" data-depth="30" aria-hidden="true">
                    <EditorialImageReveal from="right" delay={120}>
                      <div className="ab-origin__reel">
                        <LivingBambooVideo src={films.origin} mobileSrc={films.originMobile} poster={null} sizes="60vw" />
                      </div>
                    </EditorialImageReveal>
                  </figure>
                )}
              </div>
            </EditorialStoryChapter>
          )}

          {/* 02 — Material: a wide strip, the title set across its lower edge */}
          {material && (
            <EditorialStoryChapter index={2} cfg={C2} label={label(material)} title={tx(material.title)}>
              <div className="ab-material">
                <figure className="ab-material__strip">
                  <EditorialImageReveal from="left">
                    {films?.material ? (
                      <div className="ab-material__film">
                        <LivingBambooVideo src={films.material} poster={pic(material, PICKS.material.strip)?.src ?? null} sizes="100vw" />
                      </div>
                    ) : (
                      pic(material, PICKS.material.strip)?.src && (
                        <div className="ab-material__film">
                          <Image src={pic(material, PICKS.material.strip)!.src!} alt={alt(material, PICKS.material.strip)} fill sizes="100vw" />
                        </div>
                      )
                    )}
                    <span className="ab-material__fade" aria-hidden="true" />
                  </EditorialImageReveal>
                  <div className="ab-material__title">
                    <div className="container">{title("02", tx(material.title))}</div>
                  </div>
                  {cap(material, PICKS.material.strip)}
                </figure>
                <div className="ab-grid container ab-material__rest">
                  {body(paras(material), 1, "ab-material__body")}
                  <figure className="ab-material__sat ab-material__sat--a" data-depth="52">
                    <EditorialImageReveal from="bottom" delay={150}>
                      {photo(material, PICKS.material.nodeA, "1 / 1", "(min-width: 1024px) 18vw, 44vw")}
                    </EditorialImageReveal>
                    {cap(material, PICKS.material.nodeA)}
                  </figure>
                  <figure className="ab-material__sat ab-material__sat--b" data-depth="36">
                    <EditorialImageReveal from="bottom" delay={270}>
                      {photo(material, PICKS.material.nodeB, "4 / 5", "(min-width: 1024px) 14vw, 44vw")}
                    </EditorialImageReveal>
                    {cap(material, PICKS.material.nodeB)}
                  </figure>
                </div>
              </div>
            </EditorialStoryChapter>
          )}

          {/* 03 — Philosophy: a pause. One sentence on moss (or on the misty film), V behind */}
          {philosophy && (
            <EditorialStoryChapter index={3} cfg={C3} label={label(philosophy)} title={tx(philosophy.statement) || tx(philosophy.title)}>
              {films?.philosophy && (
                <div className="ab-ch__bg" aria-hidden="true">
                  <LivingBambooVideo src={films.philosophy} poster={null} sizes="100vw" />
                </div>
              )}
              <div className="ab-phil container">
                {tx(philosophy.statement) && <ScrollTextReveal as="h2" id="ch-03" text={tx(philosophy.statement)} className="ab-phil__statement" delay={150} />}
                {(tx(philosophy.title) || paras(philosophy).length > 0) && (
                  <div className="ab-phil__after">
                    {tx(philosophy.title) && (
                      <p className="ab-phil__sub" data-reveal="rise">
                        {tx(philosophy.title)}
                      </p>
                    )}
                    {body(paras(philosophy), 1)}
                  </div>
                )}
              </div>
            </EditorialStoryChapter>
          )}

          {/* 04 — Craft: floating collage in four ratios, C behind; pictures first, words after */}
          {craft && (
            <EditorialStoryChapter index={4} cfg={C4} label={label(craft)} title={tx(craft.title)} className="ab-ch--wash ab-ch--wash-b">
              <div className="container ab-craft">
                {films?.craft && (
                  <div className="ab-craft__reel" data-depth="24" aria-hidden="true">
                    <EditorialImageReveal from="left">
                      <div className="ab-craft__film">
                        <LivingBambooVideo src={films.craft} poster={null} sizes="80vw" />
                      </div>
                    </EditorialImageReveal>
                  </div>
                )}
                <div className="ab-craft__text">
                  {title("04", tx(craft.title))}
                  {paras(craft).map((p, i) => (
                    <p key={i} className="ab-craft__quote" data-reveal="rise" style={rise(6 + i)}>
                      <FocusText text={p} />
                    </p>
                  ))}
                </div>
                <div className="ab-memory">
                  {craftSpots.map((spot, k) => (
                    <figure
                      key={k}
                      className="ab-memory__item"
                      style={{ '--x': `${spot.x}%`, '--y': `${(spot.y / MEMORY_H) * 100}%`, '--w': `${spot.w}%`, '--mw': `${spot.w * 2}vw` } as CSSProperties}
                    >
                      <div data-depth={spot.depth}>
                        <EditorialImageReveal from={spot.from} delay={(k % 3) * 120}>
                          {photo(craft, k, spot.ratio, "(min-width: 1024px) 30vw, 50vw")}
                        </EditorialImageReveal>
                        {cap(craft, k)}
                      </div>
                    </figure>
                  ))}
                </div>
              </div>
            </EditorialStoryChapter>
          )}

          {/* 05 — Design: sketch to reality, then the same journey for a second piece */}
          {design && (
            <EditorialStoryChapter index={5} cfg={C5} label={label(design)} title={tx(design.title)}>
              <div className="ab-design__intro container">
                {title("05", tx(design.title))}
                {body(paras(design), 1)}
              </div>
              <SketchToReality
                sketch={{ src: pic(design, PICKS.design.sketch)?.src ?? null, alt: alt(design, PICKS.design.sketch), ratio: '3 / 2' }}
                photo={{ src: pic(design, PICKS.design.photo)?.src ?? null, alt: alt(design, PICKS.design.photo), ratio: '8 / 7' }}
                steps={vi ? ['Ký họa', 'Hoàn thiện nét', 'Sản phẩm'] : ['Sketch', 'Line complete', 'The piece']}
              />
              <div className="ab-grid container ab-design__more">
                <figure className="ab-design__a" data-depth="40">
                  <EditorialImageReveal from="left">
                    {photo(design, PICKS.design.sketch2, "4 / 5", "(min-width: 1024px) 24vw, 50vw", true)}
                  </EditorialImageReveal>
                  {cap(design, PICKS.design.sketch2)}
                </figure>
                <figure className="ab-design__b" data-depth="56">
                  <EditorialImageReveal from="bottom" delay={150}>
                    {photo(design, PICKS.design.photo2, "16 / 9", "(min-width: 1024px) 40vw, 100vw")}
                  </EditorialImageReveal>
                  {cap(design, PICKS.design.photo2)}
                </figure>
                <figure className="ab-design__c" data-depth="32">
                  <EditorialImageReveal from="right" delay={280}>
                    {photo(design, PICKS.design.detail, "4 / 5", "(min-width: 1024px) 20vw, 50vw")}
                  </EditorialImageReveal>
                  {cap(design, PICKS.design.detail)}
                </figure>
              </div>
            </EditorialStoryChapter>
          )}

          {/* 06 — Space: out of the material story into a lived space, full bleed */}
          {space && (
            <EditorialStoryChapter index={6} cfg={C6} label={label(space)} title={tx(space.title)} head={false}>
              <SpaceFrame>
                <div className="ab-space__media" data-depth="30">
                  {films?.space ? (
                    <LivingBambooVideo src={films.space} poster={pic(space, 0)?.src ?? null} sizes="100vw" />
                  ) : (
                    pic(space, 0)?.src && <Image src={pic(space, 0)!.src!} alt={alt(space, 0)} fill sizes="100vw" />
                  )}
                </div>
                <div className="ab-space__shade" aria-hidden="true" />
                <div className="ab-space__cap container">
                  <span className="ab-ch__mark" data-journey-anchor aria-hidden="true" />
                  <p className="ab-ch__label" data-reveal="rise">
                    <span className="ab-ch__num">06</span>
                    <span aria-hidden="true"> — </span>
                    {label(space)}
                  </p>
                  <h2 id="ch-06" className="ab-space__title" data-reveal="rise" style={rise(1)}>
                    {tx(space.title)}
                  </h2>
                  {paras(space).map((p, i) => (
                    <p key={i} className="ab-space__text" data-reveal="rise" style={rise(i + 2)}>
                      {p}
                    </p>
                  ))}
                </div>
              </SpaceFrame>
            </EditorialStoryChapter>
          )}

          {/* 07 — Vision: back to ivory, a manifesto and room to breathe */}
          {vision && (
            <EditorialStoryChapter index={7} cfg={C7} label={label(vision)} title={tx(vision.title)}>
              <div className="ab-vision container">
                {title("07", tx(vision.title), "ab-title--manifesto")}
                {body(paras(vision), 2)}
                {(a?.principles.length ?? 0) > 0 && (
                  <BambooValues
                    heading={d.common.values}
                    items={a!.principles.map((p) => ({ title: tx(p.title), text: tx(p.text) }))}
                  />
                )}
                <div className="ab-cta" data-reveal="rise">
                  <TransitionLink href={`/${locale}/collections`} className="btn btn--ghost">
                    {d.home.exploreCollections}
                  </TransitionLink>
                </div>
              </div>
            </EditorialStoryChapter>
          )}
        </ParallaxScope>
      </FogDissolveTransition>
    </div>
  );
}
