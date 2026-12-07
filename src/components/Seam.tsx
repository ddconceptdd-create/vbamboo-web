/**
 * A gold "bamboo node" line drawn across between two chapters of a page (rules.css,
 * .vb-seam). Zero height, so it never moves the layout; it draws once when it
 * comes into view (RevealObserver, data-rule).
 */
export default function Seam() {
  return (
    <div className="vb-seam" data-rule aria-hidden="true">
      <i />
    </div>
  );
}
