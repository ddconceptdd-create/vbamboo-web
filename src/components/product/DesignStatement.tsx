/** One centred serif line, no call to action. */
export default function DesignStatement({ text, missing }: { text: string; missing: string | null }) {
  if (!text && !missing) return null;
  return (
    <section className="ed-statement" aria-label={text || undefined}>
      {text ? (
        <blockquote className="ed-statement__text" data-reveal>
          <p>{text}</p>
        </blockquote>
      ) : (
        <p className="ed-missing">{missing}</p>
      )}
    </section>
  );
}
