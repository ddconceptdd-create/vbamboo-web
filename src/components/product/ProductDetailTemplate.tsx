import Seam from '@/components/Seam';
import EnquireButton from '@/components/EnquireButton';
import ProductConfigurator, { type Option } from '@/components/ProductConfigurator';
import ProductFinishSelector from '@/components/ProductFinishSelector';
import ProductHero from '@/components/ProductHero';
import ProductStory, { type StoryVisual } from '@/components/ProductStory';
import ProductSubnav from '@/components/ProductSubnav';
import TechnicalDrawings from '@/components/TechnicalDrawings';
import ZoomLightbox from '@/components/ZoomLightbox';
import { categoryLabel, getDict, t, type Bi, type Locale } from '@/i18n';
import { dimensionsState, getCollections, getProducts, getSite, IS_PRODUCTION, productName, toCard, type Product } from '@/lib/content';
import DesignStatement from './DesignStatement';
import DesignStory from './DesignStory';
import MaterialMosaic from './MaterialMosaic';
import PurchaseInquiry from './PurchaseInquiry';
import RelatedProducts from './RelatedProducts';
import SelectedVersion from './SelectedVersion';
import type { SlotImage } from './Slot';
import SpatialGallery from './SpatialGallery';
import DrawingRequest from './DrawingRequest';
import HorizontalDimensionsTable from './HorizontalDimensionsTable';
import InteractiveProductViewer from './InteractiveProductViewer';
import OrthographicDrawingGrid from './OrthographicDrawingGrid';
import ProductQuickInfo from './ProductQuickInfo';
import ProductTechnicalSection from './ProductTechnicalSection';

// DD 13/12 chuyển trang sản phẩm sang nền kem sáng, đặt true để quay lại bản đêm ngày 7/12
const NIGHT = false;

const fmt = (n: number) => n.toLocaleString('en-US').replace(/,/g, ' ');
const pad = (n: number) => String(n).padStart(2, '0');
const glassPhoto = (src: string | null | undefined) => (src ? `url("${src}")` : 'none');

/**
 * The one product page layout, shared by every category (chair, sofa, table, lamp, shelf…):
 * hero → overview → design story → form & size (scroll story) → spaces → statement →
 * materials mosaic → technical specs → versions → enquiry → related.
 * A missing photo keeps its slot (blurred, with the filename to add on previews), so the
 * layout stays the same while photos are added. Missing text is never invented.
 */
export default async function ProductDetailTemplate({ p, locale }: { p: Product; locale: Locale }) {
  const d = getDict(locale);
  const dp = d.product;
  const [collections, products, site] = await Promise.all([getCollections(), getProducts(), getSite()]);
  // Launch: request-a-quote only. Approved prices appear per market once enabled.
  const price =
    site?.showPrices && p.prices?.approved
      ? locale === 'vi'
        ? p.prices.vnd && `${p.prices.vnd.toLocaleString('vi-VN')} ₫`
        : p.prices.usd && `US$${p.prices.usd.toLocaleString('en-US')}`
      : null;
  const collection = collections.find((c) => c.slug === p.collection) ?? null;
  const name = productName(p, locale);
  const dimState = dimensionsState(p);
  const dims = dimState === 'hidden' ? null : p.dimensions;
  const preview = !IS_PRODUCTION;
  const hint = (file: string) => (preview ? `${dp.addPhoto} · ${file}` : null);
  const missingText = (field: string) => (preview ? `${dp.addText} (${field})` : null);

  const shots = p.gallery.filter((g) => g.image).map((g) => ({ src: g.image as string, alt: t(g.alt, locale) || name, kind: g.kind, ratio: g.ratio }));
  const rooms = shots.filter((g) => g.kind === 'architectural');
  const studios = shots.filter((g) => g.kind === 'studio');
  const details = shots.filter((g) => g.kind === 'detail');
  const opener = rooms[0] ?? null;
  const heroSrc = p.opening.image ?? p.heroImage;

  const opt = (o: { key: string; name: Bi; detail: Bi; swatchColor: string; swatchImage: string | null }): Option => ({
    key: o.key,
    name: t(o.name, locale),
    detail: t(o.detail, locale),
    swatchColor: o.swatchColor || null,
    swatchImage: o.swatchImage,
  });
  const finishes = p.frameFinishes.map(opt);
  const fabrics = p.upholstery.map(opt);
  const versionImages = p.versionImages.filter((v) => v.image).map((v) => ({ finish: v.finish, fabric: v.fabric, image: v.image as string }));
  const studio = studios[0]?.src ?? p.heroImage;
  const related = products
    .filter((x) => x.collection === p.collection && x.slug !== p.slug)
    .slice(0, 4)
    .map((x) => toCard(x, locale, collections));
  // Only the product sheet is public. 2D / 3D production files go privately by email (DD, 29 Nov).
  const downloads = p.downloads.filter((x) => x.file && x.kind === 'sheet');
  const features = p.features.map((f) => t(f, locale)).filter(Boolean);
  const materials = p.materials.map((m) => ({ label: t(m.label, locale), value: t(m.value, locale) })).filter((m) => m.value);
  const swatches = p.materialSwatches.filter((s) => s.image).map((s) => ({ src: s.image as string, alt: t(s.name, locale) }));
  // One versions section per product: the editions accordion when there are photos of two or
  // more editions, otherwise the finish/fabric configurator.
  const hasEditions = p.editions.length > 1;
  const hasConfigurator = !hasEditions && (finishes.length > 0 || fabrics.length > 0);
  const cutout = p.heroStyle !== 'photo';
  const defaults = { finish: finishes[0]?.key ?? null, fabric: fabrics[0]?.key ?? null };
  const typeText = t(p.typeLabel, locale) || categoryLabel(p.category, locale, true);
  const enquire = (cls: string) => <EnquireButton locale={locale} slug={p.slug} defaults={defaults} label={dp.enquire} className={cls} />;

  // Keep the form story short. The interactive model lives in the size section.
  const storySteps = (features.length ? features : [typeText || dp.formTitle])
    .slice(0, 2)
    .map((f, i) => ({
      eyebrow: `${dp.nav.form} · ${pad(i + 1)}`,
      title: f,
    }));
  const storyPhotos = [p.showcase.cutout ?? p.heroImage, ...studios.map((g) => g.src)].filter((x, i, a): x is string => !!x && a.indexOf(x) === i);
  const storyVisual: StoryVisual = p.turntable
    ? { kind: 'video', src: p.turntable, poster: p.heroImage }
    : { kind: 'photos', images: storyPhotos.map((src) => ({ src, alt: name })), contain: cutout };

  // Spaces slider: the room views after the opening one, then every studio photo (DD, 30 Nov).
  // Fewer than three photos in all: blurred stand-ins keep the row full.
  const roomShots = rooms.filter((r) => r.src !== heroSrc);
  const roomBlur = p.cardImage ?? heroSrc ?? null;
  const spaces = [
    // room views keep their own shape so the piece is never cropped (DD, 13 Dec); studio photos stay 4:5
    ...roomShots.map((r, i) => ({ image: r as SlotImage, ratio: r.ratio, contain: true, caption: `${dp.space} · ${pad(i + 1)}`, blur: roomBlur, hint: null as string | null })),
    ...studios.map((s, i) => ({ image: s as SlotImage, ratio: 4 / 5 as number | null, contain: false, caption: `${dp.shot.studio} · ${pad(i + 1)}`, blur: roomBlur, hint: null as string | null })),
  ];
  for (let k = roomShots.length; spaces.length < 3; k++) {
    spaces.push({ image: null, ratio: null, contain: false, caption: `${dp.space} · ${pad(k + 1)}`, blur: roomBlur, hint: hint(`room-${pad(k + 1)}.jpg`) });
  }

  // Materials mosaic: close-ups first, then the material swatches (studio views live in the spaces slider).
  const closeSources = [...details, ...swatches];
  const closeBlur = details[0]?.src ?? swatches[0]?.src ?? p.heroImage ?? null;
  const cells = [0, 1, 2].map((i) => {
    const s = closeSources[i] ?? null;
    return { image: s && { src: s.src, alt: s.alt }, caption: s?.alt ?? '', blur: closeBlur, hint: hint(`detail-${pad(details.length + i - closeSources.length + 1)}.jpg`) };
  }) as [
    { image: SlotImage; caption: string; blur: string | null; hint: string | null },
    { image: SlotImage; caption: string; blur: string | null; hint: string | null },
    { image: SlotImage; caption: string; blur: string | null; hint: string | null },
  ];

  const statement = t(p.statement, locale);
  // A draft line is only ever shown on previews, labelled, so VBamboo can judge it in place.
  const statementDraft = preview && !statement ? t(p.statementDraft, locale) : '';
  const story = [t(p.summary, locale), ...t(p.story, locale).split(/\n{2,}/)].map((s) => s.trim()).filter(Boolean);
  const designer = t(p.designer, locale);
  const versionNames = (hasEditions ? p.editions.map((e) => t(e.name, locale)) : [...finishes, ...fabrics].map((o) => o.name)).filter(Boolean);

  const sections = [
    { id: 'intro', label: dp.nav.overview },
    { id: 'form', label: dp.nav.form },
    { id: 'spaces', label: dp.nav.spaces },
    { id: 'materials', label: dp.nav.materials },
    { id: 'size', label: dp.nav.size },
    ...(p.model ? [{ id: 'viewer', label: dp.nav.model }] : []),
    ...(hasConfigurator || hasEditions ? [{ id: 'versions', label: dp.nav.versions }] : []),
    { id: 'enquire', label: dp.nav.enquire },
  ];
  // Line versions (charcoal on transparent) where they exist; the originals otherwise.
  const drawingList = p.drawings.map((x) => ({ image: x.line ?? x.image, caption: t(x.caption, locale), background: x.line ? ('light' as const) : x.background }));
  const orthoDrawings = p.drawings
    .map((x) => ({ src: (x.line ?? x.image) as string, caption: t(x.caption, locale), view: x.view }))
    .filter((x) => x.src);
  const drawing = (
    <TechnicalDrawings
      drawings={drawingList}
      dims={dims}
      labels={{ front: dp.front, side: dp.side, plan: dp.plan, schematic: dp.schematic, mm: dp.mm, open: dp.openDrawing }}
    />
  );
  const dimsLine = dims && (
    <p className="dims__headline">
      {[dims.width, dims.depth, dims.height].map((n) => (n ? fmt(n) : '—')).join(' × ')} <span>{dp.mm}</span>
    </p>
  );

  return (
    <article
      className="product page-enter"
      data-zoom-scope
      data-page-theme={NIGHT ? 'forest' : undefined}
      data-night={NIGHT ? '' : undefined}
      style={
        {
          // photographs seen through the glass panels (statement, enquiry)
          '--glass-a': glassPhoto(rooms[1]?.src ?? heroSrc),
          '--glass-b': glassPhoto(rooms[rooms.length - 1]?.src ?? heroSrc),
        } as React.CSSProperties
      }
    >
      {/* 1 — Hero: the piece in a curated space */}
      <ProductHero
        key={p.slug}
        image={heroSrc ?? '/brand/cover.webp'}
        mobile={p.opening.mobile}
        alt={opener?.alt ?? (t(p.heroAlt, locale) || name)}
        focus={p.opening.focus}
        focusMobile={p.opening.focusMobile}
        cutout={!p.opening.image && cutout}
        collection={collection ? { name: collection.name, href: `/${locale}/collections/${collection.slug}` } : null}
        name={name}
        designer={designer}
        target={p.film && heroSrc ? 'overview' : 'intro'}
        scrollLabel={dp.scrollDown}
        film={p.film}
        filmLabels={{ play: d.home.playVideo, pause: d.home.pauseVideo }}
      />
      {/* With a film on the opening, the original photograph follows it as a full-width overview. */}
      {p.film && heroSrc && (
        <section id="overview" tabIndex={-1} className="p-overview" aria-label={name}>
          <picture>
            {p.opening.mobile && <source media="(max-width: 699px)" srcSet={p.opening.mobile} />}
            <img src={heroSrc} alt={opener?.alt ?? (t(p.heroAlt, locale) || name)} loading="lazy" decoding="async" style={{ objectPosition: p.opening.focus }} />
          </picture>
        </section>
      )}

      <ProductSubnav name={name} sections={sections} label={dp.gallery}>
        {enquire('btn p-nav__btn')}
      </ProductSubnav>

      <Seam />
      {/* 2 — Design story and quick information */}
      <DesignStory
        id="intro"
        eyebrow={collection?.name ?? dp.designStory}
        eyebrowHref={collection ? `/${locale}/collections/${collection.slug}` : null}
        title={(collection && t(collection.tagline, locale)) || typeText}
        paragraphs={story}
        missing={missingText('[VI] / [EN]')}
        badge={preview && p.sample ? <span className="badge-sample">{d.common.sample}</span> : null}
        aside={
          <ProductQuickInfo
            locale={locale}
            slug={p.slug}
            name={name}
            typeText={typeText}
            designer={designer}
            dims={dims}
            editions={hasEditions ? p.editions.map((e) => ({ name: t(e.name, locale), image: e.image, bg: e.bg })) : []}
            versionsHref={hasEditions || hasConfigurator ? '#versions' : null}
            finishes={finishes}
            fabrics={fabrics}
            button={enquire('btn')}
          />
        }
      />

      <Seam />
      {/* 3 — Form: the features pass beside the turning piece, ending on its drawing (kept before the photo sections) */}
      <ProductStory
        label={dp.nav.form}
        steps={storySteps}
        visual={storyVisual}
        drawing={drawing}
        dims={dims ? { width: dims.width || null, depth: dims.depth || null, height: dims.height || null } : null}
        dimLabels={{ width: dp.width, depth: dp.depth, height: dp.height, mm: dp.mm }}
        sizeStep={
          <div className="dims">
            <span className="eyebrow">{dp.overall}</span>
            {dimsLine || <p className="prose">{dp.dimsPending}</p>}
            <a className="link-line" href="#size">
              {dp.fullSpecs} <span className="arrow" aria-hidden="true">↓</span>
            </a>
          </div>
        }
      />

      <Seam />
      {/* 4 — Spatial experience */}
      <SpatialGallery id="spaces" eyebrow={name} title={dp.spacesTitle} slots={spaces} enlarge={dp.enlarge} labels={{ prev: dp.prev, next: dp.next }} />

      <Seam />
      {/* 5 — Design statement (only a line VBamboo approved; previews show where it goes) */}
      <DesignStatement
        text={statement || statementDraft}
        draftLabel={statementDraft ? dp.statementDraft : null}
        missing={missingText('Statement:')}
      />

      {/* 6 — Materials & craftsmanship */}
      <MaterialMosaic
        id="materials"
        eyebrow={dp.nav.materials}
        title={dp.craftTitle}
        cells={cells}
        materials={materials}
        line={d.footer.tagline}
        missing={missingText('## Chất liệu')}
        enlarge={dp.enlarge}
      />

      <Seam />
      {/* 7 — Size & drawings: orthographic drawings beside the 3D viewer, then the dimension table */}
      <ProductTechnicalSection
        id="size"
        viewerId={p.model ? 'viewer' : null}
        eyebrow={dp.nav.size}
        title={dp.specsTitle}
        drawings={
          orthoDrawings.length ? <OrthographicDrawingGrid drawings={orthoDrawings} enlarge={dp.enlarge} /> : null
        }
        viewer={
          <InteractiveProductViewer
            model={p.model ? { src: p.model.src, poster: p.model.poster } : null}
            fallback={p.showcase.cutout ?? studios[0]?.src ?? p.heroImage}
            alt={name}
            labels={dp.viewer}
          />
        }
        table={
          dims ? (
            <HorizontalDimensionsTable
              label={dp.tbl.size}
              unit={dp.mm}
              columns={[
                ...(dims.width ? [{ label: dp.tbl.width, value: fmt(dims.width) }] : []),
                ...(dims.depth ? [{ label: dp.tbl.depth, value: fmt(dims.depth) }] : []),
                ...(dims.height ? [{ label: dp.tbl.height, value: fmt(dims.height) }] : []),
                ...(dims.seatHeight ? [{ label: dp.tbl.seat, value: fmt(dims.seatHeight) }] : []),
              ]}
            />
          ) : (
            <p className="prose">{dp.dimsPending}</p>
          )
        }
        note={dimState === 'sample' ? <p className="badge-sample">{dp.dimsSample}</p> : null}
        facts={[
          { label: dp.typeLabel, value: typeText },
          // materials as one line, Karimoku-style (some have no label of their own)
          ...(materials.length ? [{ label: dp.nav.materials, value: materials.map((m) => (m.label ? `${m.label}: ${m.value}` : m.value)).join(' · ') }] : []),
          ...(versionNames.length ? [{ label: dp.nav.versions, value: versionNames.join(' · ') }] : []),
          ...(t(p.usage, locale) ? [{ label: dp.usage, value: t(p.usage, locale) }] : []),
        ]}
        request={
          <>
            {downloads.length > 0 && (
              <ul className="tech__downloads">
                {downloads.map((f, i) => (
                  <li key={i}>
                    <a href={f.file as string} download>
                      <span>{t(f.label, locale) || dp.kind[f.kind]}</span>
                      <span className="downloads__kind">
                        {dp.kind[f.kind]} · {String(f.file).split('.').pop()?.toUpperCase()}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
            <DrawingRequest note={dp.drawingsPrivate} label={dp.requestDrawings} href={`/${locale}/quote?product=${p.slug}&drawings=yes`} />
          </>
        }
      />

      <Seam />
      {/* 8 — Versions: the choice travels to the enquiry */}
      {hasConfigurator && (
        <section id="versions" className="section p-versions" aria-labelledby="versions-h">
          <div className="container">
            <header className="p-head">
              <span className="eyebrow">{dp.nav.versions}</span>
              <h2 id="versions-h" className="section-head__title">
                {dp.versionsTitle}
              </h2>
              <p className="prose">{dp.versionsLead}</p>
            </header>
            <ProductConfigurator
              productName={name}
              finishes={finishes}
              fabrics={fabrics}
              versionImages={versionImages}
              fallbackImage={studio}
              labels={{ finish: dp.finish, upholstery: dp.upholstery, selected: dp.selected, missing: dp.versionPhotoMissing }}
            />
          </div>
        </section>
      )}
      {hasEditions && (
        <ProductFinishSelector
          editions={p.editions.map((e) => ({ key: e.key, name: t(e.name, locale), note: t(e.note, locale), image: e.image, room: e.room, cutout: e.cutout, bg: e.bg, dark: e.dark }))}
          material={p.editionMaterial ? t(p.editionMaterial, locale) : ''}
          focus={p.editionFocus}
          syncKeys={fabrics.map((f) => f.key)}
          quoteHref={`/${locale}/quote?product=${p.slug}${defaults.finish ? `&finish=${defaults.finish}` : ''}`}
          labels={{
            eyebrow: dp.finishesEyebrow,
            title: dp.finishesTitle,
            lead: `${dp.finishesLead} ${dp.finishesPrefill}`,
            edition: `VBamboo / ${p.editionMaterial?.en ? `${p.editionMaterial.en} edition` : 'Edition'}`,
            choose: dp.finishesChoose,
            show: dp.finishesShow,
          }}
        />
      )}

      <Seam />
      {/* 9 — Compact purchase enquiry */}
      <PurchaseInquiry
        id="enquire"
        eyebrow={dp.nav.enquire}
        title={dp.inquiryTitle.replace('{name}', name)}
        note={dp.enquireNote}
        price={price || null}
        version={<SelectedVersion label={dp.selectedVersion} defaults={defaults} finishes={finishes} fabrics={fabrics} />}
        button={enquire('btn')}
        collection={collection ? { label: d.common.exploreCollection, href: `/${locale}/collections/${collection.slug}` } : null}
      />

      {/* 10 — Related pieces */}
      <RelatedProducts title={dp.related} cards={related} locale={locale} />

      <ZoomLightbox labels={{ close: d.nav.close, prev: dp.prev, next: dp.next, zoomIn: dp.zoomIn, zoomOut: dp.zoomOut, hint: dp.zoomHint }} />
    </article>
  );
}
