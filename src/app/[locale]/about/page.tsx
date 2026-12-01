import type { Metadata } from 'next';
import type { CSSProperties } from 'react';
import Link from 'next/link';
import AboutHero from '@/components/AboutHero';
import Media from '@/components/Media';
import EditorialCollage, { MissingTile, type CollageImage } from '@/components/story/EditorialCollage';
import JourneyPath from '@/components/story/JourneyPath';
import OrganicHeroTransition from '@/components/story/OrganicHeroTransition';
import ParallaxScope from '@/components/story/ParallaxScope';
import ScrollStorySection from '@/components/story/ScrollStorySection';
import ScrollTextReveal from '@/components/story/ScrollTextReveal';
import { getDict, t, type Locale } from '@/i18n';
import { getAbout, type AboutChapter } from '@/lib/content';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: getDict(locale).nav.about };
}

/*
 * About: one continuous journey on ivory, in six chapters taken in order from
 * content/about/info.txt — Origin, Material, Philosophy, Craft, Design, Vision.
 * Forest theme (DD, 1 Dec): textured moss green, gold headings, ivory text.
 * The bamboo-forest opening is unchanged; the page rises over it with a leaf edge.
 */
export default async function AboutPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  const a = await getAbout();
  const ch = a?.chapters ?? [];
  const tx = (v: Parameters<typeof t>[0]) => t(v, locale);
  const paras = (c?: AboutChapter) =>
    tx(c?.text)
      .split(/\n\s*\n/)
      .map((s) => s.trim())
      .filter(Boolean);
  const pics = (c?: AboutChapter): CollageImage[] =>
    (c?.images ?? []).map((im) => ({ src: im.src, alt: tx(im.caption) || tx(c?.title), caption: tx(im.caption) || undefined }));
  const label = (c?: AboutChapter) => tx(c?.eyebrow) || tx(c?.title);
  const rise = (i: number): CSSProperties => ({ '--d': `${i * 120}ms` }) as CSSProperties;
  const blur = a?.heroImage ?? null;

  const [origin, material, philosophy, craft, design, vision] = ch;
  const visionText = paras(vision);
  const visionPic = vision?.images[0];

  return (
    <div className="about about--story page-enter" data-page-theme="forest">
      <OrganicHeroTransition
        hero={
          <AboutHero
            image={a?.heroImage ?? null}
            lines={tx(a?.title).split(/\s+[–—-]\s+|,\s+/).filter(Boolean)}
            target="intro"
            scrollLabel={d.product.scrollDown}
            headerOver={false}
          />
        }
      >
        <div className="story">
          <JourneyPath />

          {/* 01 — Origin: centred, a lot of air, one short introduction */}
          {origin && (
            <ScrollStorySection index={1} id="intro" label={label(origin)} title={tx(origin.title)} className="story-ch--origin">
              <div className="container story-ch__intro">
                {paras(origin).map((p, i) => (
                  <p key={i} data-reveal="rise" style={rise(i + 2)}>
                    {p}
                  </p>
                ))}
              </div>
              {origin.images.length > 0 && <EditorialCollage preset="origin" images={pics(origin)} blur={blur} />}
            </ScrollStorySection>
          )}

          {/* 02 — Material: asymmetric collage of grove, node, culm, shoots */}
          {material && (
            <ScrollStorySection index={2} label={label(material)} title={tx(material.title)}>
              <EditorialCollage
                preset="material"
                images={pics(material)}
                blur={blur}
                text={paras(material).map((p, i) => (
                  <p key={i} data-reveal="rise" style={rise(i + 1)}>
                    {p}
                  </p>
                ))}
              />
            </ScrollStorySection>
          )}

          {/* 03 — Philosophy: one statement, centred, with room to breathe */}
          {philosophy && (
            <ScrollStorySection index={3} label={label(philosophy)} className="story-ch--philosophy">
              {tx(philosophy.statement) && (
                <div className="story-statement container">
                  <ScrollTextReveal as="p" text={tx(philosophy.statement)} className="story-statement__text" delay={150} />
                </div>
              )}
              {(tx(philosophy.title) || paras(philosophy).length > 0) && (
                <div className="container story-ch__intro story-ch__intro--after">
                  {tx(philosophy.title) && <ScrollTextReveal as="h2" text={tx(philosophy.title)} className="story-ch__subtitle" />}
                  {paras(philosophy).map((p, i) => (
                    <p key={i} data-reveal="rise" style={rise(i + 1)}>
                      {p}
                    </p>
                  ))}
                </div>
              )}
            </ScrollStorySection>
          )}

          {/* 04 — Craft: hands, joints, finishing */}
          {craft && (
            <ScrollStorySection index={4} label={label(craft)} title={tx(craft.title)}>
              <EditorialCollage
                preset="craft"
                images={pics(craft)}
                blur={blur}
                text={paras(craft).map((p, i) => (
                  <p key={i} className="collage__quote" data-reveal="rise" style={rise(i + 1)}>
                    {p}
                  </p>
                ))}
              />
            </ScrollStorySection>
          )}

          {/* 05 — Design: sketch, material, finished piece */}
          {design && (
            <ScrollStorySection index={5} label={label(design)} title={tx(design.title)}>
              <EditorialCollage
                preset="design"
                images={pics(design)}
                blur={blur}
                text={paras(design).map((p, i) => (
                  <p key={i} data-reveal="rise" style={rise(i + 1)}>
                    {p}
                  </p>
                ))}
              />
            </ScrollStorySection>
          )}

          {/* 06 — Vision: bamboo in contemporary space, then on to the collections */}
          {vision && (
            <ScrollStorySection index={6} label={label(vision)} title={tx(vision.title)} className="story-ch--vision">
              {visionText[0] && (
                <div className="container story-ch__intro">
                  <p className="story-ch__lead" data-reveal="rise" style={rise(2)}>
                    {visionText[0]}
                  </p>
                </div>
              )}
              {visionPic && (
                <ParallaxScope className="story-vision container">
                  <figure className="story-vision__figure">
                    <div className="story-vision__float" data-depth="36">
                      {visionPic.src ? (
                        <Media src={visionPic.src} alt={tx(visionPic.caption) || tx(vision.title)} ratio="16 / 9" sizes="(min-width: 1440px) 1328px, 100vw" reveal />
                      ) : (
                        <MissingTile ratio="16 / 9" blur={blur} />
                      )}
                      {tx(visionPic.caption) && <figcaption className="collage__caption">{tx(visionPic.caption)}</figcaption>}
                    </div>
                  </figure>
                </ParallaxScope>
              )}
              {visionText.length > 1 && (
                <div className="container story-ch__intro">
                  {visionText.slice(1).map((p, i) => (
                    <p key={i} data-reveal="rise" style={rise(i)}>
                      {p}
                    </p>
                  ))}
                </div>
              )}
              {(a?.principles.length ?? 0) > 0 && (
                <div className="container story-values" aria-labelledby="values-h">
                  <h3 id="values-h" className="story-values__title" data-reveal="rise">
                    {d.common.values}
                  </h3>
                  <ol className="story-values__list">
                    {a!.principles.map((p, i) => (
                      <li key={i} data-reveal="rise" style={rise(i)}>
                        <h4>{tx(p.title)}</h4>
                        <p>{tx(p.text)}</p>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
              <div className="container story-cta" data-reveal="rise">
                <Link href={`/${locale}/collections`} className="btn btn--ghost">
                  {d.home.exploreCollections}
                </Link>
              </div>
            </ScrollStorySection>
          )}
        </div>
      </OrganicHeroTransition>
    </div>
  );
}
