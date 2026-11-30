import { EdSection, EdHead } from './Editorial';
import Slot, { type SlotImage } from './Slot';

/** Spatial experience: a dark band, centred heading, three architectural views with captions. */
export default function SpatialGallery({
  id,
  eyebrow,
  title,
  slots,
  enlarge,
}: {
  id: string;
  eyebrow: string;
  title: string;
  slots: { image: SlotImage; caption: string; blur: string | null; hint: string | null }[];
  enlarge: string;
}) {
  return (
    <EdSection id={id} tone="dark" className="ed-spaces" labelledBy={`${id}-h`}>
      <EdHead eyebrow={eyebrow} title={title} id={`${id}-h`} center className="ed-spaces__head" />
      <ul className="ed-spaces__list">
        {slots.map((s, i) => (
          <li key={i}>
            <figure>
              <Slot image={s.image} ratio="4 / 5" sizes="(min-width: 960px) 30vw, 100vw" blur={s.blur} hint={s.hint} caption={s.caption} enlarge={enlarge} delay={i * 100} />
              <figcaption className="ed-caption">{s.caption}</figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </EdSection>
  );
}
