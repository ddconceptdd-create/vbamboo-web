'use client';

import Image from 'next/image';
import { useEffect, useId, useRef, useState } from 'react';

export type Pic = {
  src: string;
  alt: string;
  caption?: string;
};

export type Block = {
  id: string;
  num: string;
  label: string;
  title: string;
  statement?: string;
  paragraphs: string[];
  tone: 'light' | 'dark';
  still: Pic | null;
  gallery: Pic[];
};

export type Props = {
  intro: {
    src: string | null;
    alt: string;
    title: string;
    eyebrow: string;
    scrollLabel: string;
  };
  blocks: Block[];
  finale: {
    src: string | null;
    alt: string;
    title: string;
    text: string;
  };
  children?: React.ReactNode;
};

type StoryImageProps = {
  src: string | null;
  alt: string;
  sizes: string;
  priority?: boolean;
};

type StoryTextProps = {
  as: 'h2' | 'p';
  text: string;
  className: string;
  id?: string;
};

type MeasuredText = {
  element: HTMLElement;
  output: HTMLElement;
  words: HTMLSpanElement[];
};

const STILL_SIZES = '(min-width: 960px) 50vw, 100vw';
const GALLERY_SIZES = '(min-width: 960px) 16vw, 50vw';

/** Share of the sticky travel used by the intro and finale motion; the rest holds the full frame. */
const HOLD = 0.78;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

function easeInOutCubic(value: number) {
  return value < 0.5
    ? 4 * value * value * value
    : 1 - Math.pow(-2 * value + 2, 3) / 2;
}

function writeProgress(
  element: HTMLElement,
  property: string,
  value: number,
) {
  const next = value.toFixed(5);

  if (element.style.getPropertyValue(property) !== next) {
    element.style.setProperty(property, next);
  }
}

function StoryImage({
  src,
  alt,
  sizes,
  priority = false,
}: StoryImageProps) {
  if (!src) {
    return (
      <div
        className="st-placeholder"
        aria-hidden="true"
      />
    );
  }

  return (
    <Image
      className="st-image"
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
    />
  );
}

/**
 * The original text remains available to screen readers.
 * The second span is populated only after hydration.
 */
function StoryText({
  as: Tag,
  text,
  className,
  id,
}: StoryTextProps) {
  return (
    <Tag
      id={id}
      className={`st-text ${className}`}
    >
      <span className="st-source">{text}</span>
      <span className="st-lines" aria-hidden="true" />
    </Tag>
  );
}

/**
 * Measure the real wrapping of each heading and paragraph.
 * All words are inserted before reading their positions.
 */
function splitLines(container: HTMLElement, animate: boolean) {
  const elements = Array.from(
    container.querySelectorAll<HTMLElement>('.st-text'),
  );

  const measured: MeasuredText[] = [];

  for (const element of elements) {
    const source = element.querySelector<HTMLElement>('.st-source');
    const output = element.querySelector<HTMLElement>('.st-lines');

    if (!source || !output) continue;

    const text = source.textContent?.trim() ?? '';

    if (!text) continue;

    const tokens = text.split(/[ \t\r\n]+/);
    const words: HTMLSpanElement[] = [];
    const fragment = document.createDocumentFragment();

    for (let i = 0; i < tokens.length; i += 1) {
      const word = document.createElement('span');

      word.className = 'st-word';
      word.textContent = tokens[i];

      if (i > 0) {
        fragment.appendChild(document.createTextNode(' '));
      }

      fragment.appendChild(word);
      words.push(word);
    }

    element.setAttribute('data-st-split', '');
    output.setAttribute('data-st-mode', 'measure');
    output.replaceChildren(fragment);

    measured.push({
      element,
      output,
      words,
    });
  }

  const groups = measured.map(({ output, words }) => {
    const rows: string[][] = [];
    let previousTop: number | null = null;

    for (const word of words) {
      const top = word.offsetTop;

      if (
        previousTop === null ||
        Math.abs(top - previousTop) > 2
      ) {
        rows.push([]);
        previousTop = top;
      }

      rows[rows.length - 1].push(word.textContent ?? '');
    }

    return {
      output,
      rows,
    };
  });

  let lineIndex = 0;

  for (const { output, rows } of groups) {
    const fragment = document.createDocumentFragment();

    for (const row of rows) {
      const line = document.createElement('span');
      const inner = document.createElement('span');

      line.className = 'st-line';
      inner.className = 'st-line__in';

      inner.textContent = row.join(' ');

      inner.style.setProperty(
        '--st-delay',
        `${lineIndex * 70}ms`,
      );

      line.appendChild(inner);
      fragment.appendChild(line);

      lineIndex += 1;
    }

    output.replaceChildren(fragment);

    output.setAttribute(
      'data-st-mode',
      animate ? 'enter' : 'ready',
    );
  }

  container.removeAttribute('data-st-wait');
}

/**
 * Restore the original React-rendered text.
 */
function restoreLines(container: HTMLElement) {
  container.removeAttribute('data-st-wait');

  const elements = container.querySelectorAll<HTMLElement>('.st-text');

  for (const element of elements) {
    const output = element.querySelector<HTMLElement>('.st-lines');

    element.removeAttribute('data-st-split');

    if (output) {
      output.removeAttribute('data-st-mode');
      output.replaceChildren();
    }
  }
}

export default function AboutScrollStory({
  intro,
  blocks,
  finale,
  children,
}: Props) {
  const root = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLElement>(null);
  const introStageRef = useRef<HTMLDivElement>(null);
  const finaleRef = useRef<HTMLElement>(null);
  const finaleStageRef = useRef<HTMLDivElement>(null);

  const [active, setActive] = useState(0);

  const uid = useId();

  const introTitleId = `${uid}-intro`;
  const finaleTitleId = `${uid}-finale`;

  const activeIndex = Math.min(
    active,
    Math.max(0, blocks.length - 1),
  );

  // A chapter without a still keeps the last available image.
  let activeStill = activeIndex;

  while (activeStill >= 0 && !blocks[activeStill]?.still?.src) {
    activeStill -= 1;
  }

  const currentNumber = (
    blocks[activeIndex]?.num ??
    String(activeIndex + 1)
  ).padStart(2, '0');

  const totalNumber = String(blocks.length).padStart(2, '0');

  useEffect(() => {
    const story = root.current;
    const introElement = introRef.current;
    const introStage = introStageRef.current;
    const finaleElement = finaleRef.current;
    const finaleStage = finaleStageRef.current;

    if (
      !story ||
      !introElement ||
      !introStage ||
      !finaleElement ||
      !finaleStage
    ) {
      return;
    }

    const articles = Array.from(
      story.querySelectorAll<HTMLElement>('.st-block'),
    );

    const copies = Array.from(
      story.querySelectorAll<HTMLElement>('.st-block__content'),
    );

    const galleryBlocks = articles.filter((article) =>
      article.querySelector('.st-gallery'),
    );

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    );

    const revealed = new Set<HTMLElement>();

    let frame = 0;
    let resizeTimer: number | undefined;
    let disposed = false;

    /**
     * Scroll progress.
     * Read geometry first, then write CSS variables.
     */
    const update = () => {
      frame = 0;

      if (disposed || reducedMotion.matches) return;

      const viewportHeight = window.innerHeight;

      const introRect = introElement.getBoundingClientRect();
      const finaleRect = finaleElement.getBoundingClientRect();

      const introHeight = introStage.getBoundingClientRect().height;
      const finaleHeight = finaleStage.getBoundingClientRect().height;

      // Both frames finish a little before their stage is released, so the full picture holds for a moment.
      const introProgress = clamp(
        -introRect.top /
          Math.max(1, (introRect.height - introHeight) * HOLD),
      );

      const finaleProgress = clamp(
        -finaleRect.top /
          Math.max(1, (finaleRect.height - finaleHeight) * HOLD),
      );

      const galleryProgress = galleryBlocks.map((article) => {
        const rect = article.getBoundingClientRect();

        const progress = clamp(
          (viewportHeight - rect.top) /
            Math.max(1, viewportHeight + rect.height),
        );

        return {
          article,
          progress,
        };
      });

      writeProgress(
        introElement,
        '--p',
        introProgress,
      );

      writeProgress(
        introElement,
        '--st-open',
        easeInOutCubic(introProgress),
      );

      writeProgress(
        finaleElement,
        '--p',
        finaleProgress,
      );

      for (const { article, progress } of galleryProgress) {
        writeProgress(article, '--bp', progress);
      }
    };

    const requestUpdate = () => {
      if (disposed || frame || reducedMotion.matches) return;

      frame = window.requestAnimationFrame(update);
    };

    /**
     * Recalculate line wrapping without replaying the entrance.
     */
    const remeasure = () => {
      if (disposed || reducedMotion.matches) return;

      for (const copy of revealed) {
        if (copy.isConnected) {
          splitLines(copy, false);
        }
      }

      requestUpdate();
    };

    const onResize = () => {
      requestUpdate();

      window.clearTimeout(resizeTimer);

      resizeTimer = window.setTimeout(() => {
        remeasure();
      }, 200);
    };

    /**
     * The centre of the viewport determines the active still.
     * React state changes only when the active chapter changes.
     */
    const activeObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;

          const index = Number(
            (entry.target as HTMLElement).dataset.stIndex,
          );

          if (Number.isInteger(index) && index >= 0) {
            setActive(index);
          }
        }
      },
      {
        root: null,
        rootMargin: '-45% 0px -45% 0px',
        threshold: 0,
      },
    );

    for (const article of articles) {
      activeObserver.observe(article);
    }

    /**
     * Each text group enters only once.
     */
    const revealObserver = new IntersectionObserver(
      (entries) => {
        if (disposed || reducedMotion.matches) return;

        for (const entry of entries) {
          if (!entry.isIntersecting) continue;

          const copy = entry.target as HTMLElement;

          if (revealed.has(copy)) {
            revealObserver.unobserve(copy);
            continue;
          }

          revealed.add(copy);
          revealObserver.unobserve(copy);

          splitLines(copy, true);
        }

        requestUpdate();
      },
      {
        root: null,
        rootMargin: '0px 0px -4% 0px',
        threshold: 0,
      },
    );

    const configureMotion = () => {
      revealObserver.disconnect();

      window.cancelAnimationFrame(frame);
      window.clearTimeout(resizeTimer);

      frame = 0;

      if (reducedMotion.matches) {
        writeProgress(introElement, '--p', 1);
        writeProgress(introElement, '--st-open', 1);
        writeProgress(finaleElement, '--p', 1);

        for (const article of galleryBlocks) {
          writeProgress(article, '--bp', 1);
        }

        for (const copy of copies) {
          restoreLines(copy);
        }

        return;
      }

      for (const copy of copies) {
        if (revealed.has(copy)) {
          splitLines(copy, false);
        } else {
          copy.setAttribute('data-st-wait', '');
          revealObserver.observe(copy);
        }
      }

      requestUpdate();
    };

    configureMotion();

    window.addEventListener('scroll', requestUpdate, {
      passive: true,
    });

    window.addEventListener('resize', onResize, {
      passive: true,
    });

    reducedMotion.addEventListener('change', configureMotion);

    // Recalculate the real line breaks after web fonts finish loading.
    document.fonts.addEventListener('loadingdone', onResize);

    return () => {
      disposed = true;

      window.cancelAnimationFrame(frame);
      window.clearTimeout(resizeTimer);

      window.removeEventListener('scroll', requestUpdate);
      window.removeEventListener('resize', onResize);

      reducedMotion.removeEventListener('change', configureMotion);

      document.fonts.removeEventListener('loadingdone', onResize);

      activeObserver.disconnect();
      revealObserver.disconnect();

      for (const copy of copies) {
        restoreLines(copy);
      }

      revealed.clear();

      introElement.style.removeProperty('--p');
      introElement.style.removeProperty('--st-open');

      finaleElement.style.removeProperty('--p');

      for (const article of galleryBlocks) {
        article.style.removeProperty('--bp');
      }
    };
  }, [blocks]);

  return (
    <div className="st-story">
      <div className="st-story__track" ref={root}>
        {/* A. Opening image */}

        <section
          ref={introRef}
          className="st-intro"
          data-header-over=""
          aria-labelledby={introTitleId}
        >
          <div
            ref={introStageRef}
            className="st-intro__stage"
          >
            <div className="st-intro__mask">
              <div className="st-intro__media">
                <StoryImage
                  src={intro.src}
                  alt={intro.alt}
                  sizes="100vw"
                  priority
                />
              </div>

              <div
                className="st-intro__shade"
                aria-hidden="true"
              />
            </div>

            <div className="st-intro__opening">
              {intro.eyebrow && (
                <p className="st-intro__eyebrow">
                  {intro.eyebrow}
                </p>
              )}

              <p
                className="st-intro__small"
                aria-hidden="true"
              >
                {intro.title}
              </p>
            </div>

            <h1
              id={introTitleId}
              className="st-intro__title"
            >
              {intro.title}
            </h1>

            {intro.scrollLabel && (
              <div className="st-intro__scroll">
                <span>{intro.scrollLabel}</span>

                <span
                  className="st-intro__scroll-line"
                  aria-hidden="true"
                />
              </div>
            )}
          </div>
        </section>

        {/* B. Split-screen chapters */}

        {blocks.length > 0 && (
          <section className="st-split">
            <div className="st-split__still">
              <div
                className="st-split__base"
                aria-hidden="true"
              />

              {blocks.map((block, index) => {
                if (!block.still?.src) return null;

                const visible = index === activeStill;

                return (
                  <div
                    key={block.id}
                    className="st-split__layer"
                    data-active={visible ? 'true' : undefined}
                    aria-hidden={!visible}
                  >
                    <StoryImage
                      src={block.still.src}
                      alt={block.still.alt}
                      sizes={STILL_SIZES}
                    />
                  </div>
                );
              })}

              <div
                className="st-split__shade"
                aria-hidden="true"
              />

              <div
                className="st-split__counter"
                aria-hidden="true"
              >
                <span>{currentNumber}</span>

                <span className="st-split__slash">/</span>

                <span>{totalNumber}</span>
              </div>
            </div>

            <div className="st-split__blocks">
              {blocks.map((block, index) => {
                const headingId = `${uid}-chapter-${index}`;

                return (
                  <article
                    key={block.id}
                    id={block.id}
                    className="st-block"
                    data-tone={block.tone}
                    data-st-index={index}
                    aria-labelledby={headingId}
                  >
                    {block.still?.src && (
                      <div className="st-block__still">
                        <StoryImage
                          src={block.still.src}
                          alt={block.still.alt}
                          sizes={STILL_SIZES}
                        />
                      </div>
                    )}

                    <div className="st-block__content">
                      <div className="st-block__copy">
                        <p className="st-block__label">
                          <span>{block.num}</span>
                          <span aria-hidden="true"> — </span>
                          <span>{block.label}</span>
                        </p>

                        <StoryText
                          as="h2"
                          id={headingId}
                          className="st-block__title"
                          text={block.title}
                        />

                        {block.statement && (
                          <StoryText
                            as="p"
                            className="st-block__statement"
                            text={block.statement}
                          />
                        )}

                        {block.paragraphs.length > 0 && (
                          <div className="st-block__body">
                            {block.paragraphs.map((paragraph, i) => (
                              <StoryText
                                key={i}
                                as="p"
                                className="st-block__paragraph"
                                text={paragraph}
                              />
                            ))}
                          </div>
                        )}
                      </div>

                      {block.gallery.length > 0 && (
                        <div
                          className="st-gallery"
                          data-count={block.gallery.length}
                        >
                          {block.gallery.map((picture, i) => (
                            <figure
                              key={`${picture.src}-${i}`}
                              className="st-gallery__item"
                            >
                              <div className="st-gallery__frame">
                                <div className="st-gallery__media">
                                  <StoryImage
                                    src={picture.src}
                                    alt={picture.alt}
                                    sizes={GALLERY_SIZES}
                                  />
                                </div>
                              </div>

                              {picture.caption && (
                                <figcaption className="st-gallery__caption">
                                  {picture.caption}
                                </figcaption>
                              )}
                            </figure>
                          ))}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* C. Two halves become one image */}

        <section
          ref={finaleRef}
          className="st-finale"
          data-header-over=""
          aria-labelledby={finaleTitleId}
        >
          <div
            ref={finaleStageRef}
            className="st-finale__stage"
          >
            <div className="st-finale__half st-finale__half--l">
              <div className="st-finale__canvas">
                <StoryImage
                  src={finale.src}
                  alt={finale.alt}
                  sizes="100vw"
                />
              </div>
            </div>

            <div
              className="st-finale__half st-finale__half--r"
              aria-hidden="true"
            >
              <div className="st-finale__canvas">
                <StoryImage
                  src={finale.src}
                  alt=""
                  sizes="100vw"
                />
              </div>
            </div>

            <div
              className="st-finale__shade"
              aria-hidden="true"
            />

            <div className="st-finale__content">
              <h2
                id={finaleTitleId}
                className="st-finale__title"
              >
                {finale.title}
              </h2>

              {finale.text && (
                <p className="st-finale__text">
                  {finale.text}
                </p>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* D. Values and collections CTA */}

      <div className="st-after">
        {children}
      </div>
    </div>
  );
}
