import { EdSection, EdHead } from './Editorial';
import HSlider from './HSlider';
import Slot, { type SlotImage } from './Slot';

/**
 * Spatial experience: a dark band, centred heading, then the room views and studio photos
 * as one horizontal slider of 4:5 tiles with captions.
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
  slots: { image: SlotImage; caption: string; blur: string | null; hint: string | null }[];
  enlarge: string;
  labels: { prev: string; next: string };
}) {
  return (
    <EdSection id={id} tone="dark" className="ed-spaces" labelledBy={`${id}-h`}>
      <EdHead eyebrow={eyebrow} title={title} id={`${id}-h`} center className="ed-spaces__head" />
      <HSlider labels={{ ...labels, region: title }}>
        {slots.map((s, i) => (
          <li key={i}>
            <figure>
              <Slot image={s.image} ratio="4 / 5" sizes="(min-width: 960px) 30vw, 80vw" blur={s.blur} hint={s.hint} caption={s.caption} enlarge={enlarge} delay={Math.min(i, 3) * 100} />
              <figcaption className="ed-caption">{s.caption}</figcaption>
            </figure>
          </li>
        ))}
      </HSlider>
    </EdSection>
  );
}
