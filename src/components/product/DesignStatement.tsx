/** One centred serif line, no call to action. A draft line (previews only) carries a small label above it. */
export default function DesignStatement({
  text,
  missing,
  draftLabel = null,
}: {
  text: string;
  missing: string | null;
  draftLabel?: string | null;
}) {
  if (!text && !missing) return null;
  return (
    <section className="ed-statement" aria-label={text || undefined}>
      {text ? (
        <>
          {draftLabel && <p className="ed-missing">{draftLabel}</p>}
          <blockquote className="ed-statement__text" data-reveal>
            <p>{text}</p>
          </blockquote>
        </>
      ) : (
        <p className="ed-missing">{missing}</p>
      )}
    </section>
  );
}
