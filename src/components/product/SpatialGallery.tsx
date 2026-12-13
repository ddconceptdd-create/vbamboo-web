import { EdSection, EdHead } from './Editorial';
import HSlider from './HSlider';
import Slot, { type SlotImage } from './Slot';

/**
 * Spatial experience: a dark band, centred heading, then the room views and studio photos
 * in one horizontal slider of equal-height photos with captions. Room views keep their own
 * shape so the piece is never cropped; studio photos are 4:5.
 */
export default function SpatialGallery({
  id,
  eyebrow,
  title,
  slots,
  enlarge,
  labels,
}: {
  id: string;
  eyebrow: string;
  title: string;
  slots: { image: SlotImage; ratio: number | null; contain: boolean; caption: string; blur: string | null; hint: string | null }[];
  enlarge: string;
  labels: { prev: string; next: string };
}) {
  const ratios = slots.map((s) => s.ratio ?? 4 / 5);
  // On desktop the widest photo caps the shared row height, so every tile fits the screen.
  const widest = ratios.length ? Math.max(...ratios) : 1;
  return (
    <EdSection id={id} tone="dark" className="ed-spaces" labelledBy={`${id}-h`}>
      <EdHead eyebrow={eyebrow} title={title} id={`${id}-h`} center className="ed-spaces__head" />
      <HSlider labels={{ ...labels, region: title }}>
        {slots.map((s, i) => {
          const ratio = ratios[i];
          const style = { '--space-ratio': ratio, '--space-widest': widest } as React.CSSProperties;
          const r = (n: number) => Math.round(n * 10) / 10;
          const sizes = `(min-width: 960px) min(${r(68 * ratio)}vh, ${Math.round(640 * ratio)}px, ${r((80 * ratio) / widest)}vw), 88vw`;
          return (
            <li key={i} style={style}>
              <figure>
                <Slot
                  image={s.image}
                  ratio={`${ratio} / 1`}
                  contain={s.contain}
                  sizes={sizes}
                  blur={s.blur}
                  hint={s.hint}
                  caption={s.caption}
                  enlarge={enlarge}
                  delay={Math.min(i, 3) * 100}
                />
                <figcaption className="ed-caption">{s.caption}</figcaption>
              </figure>
            </li>
          );
        })}
      </HSlider>
    </EdSection>
  );
}
