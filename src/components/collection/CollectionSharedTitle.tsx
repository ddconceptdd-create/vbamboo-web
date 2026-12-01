/**
 * The collection name: one element in both modes. In the overview it is centred
 * and large; in the detail view the same element sits small at the top left, and
 * GSAP Flip carries it from one place to the other. --len sizes it to its length.
 */
export default function CollectionSharedTitle({ name }: { name: string }) {
  return (
    <div className="cine-title" style={{ '--len': Math.max(name.length, 4) } as React.CSSProperties}>
      <h2 className="cine-title__text" data-title>
        <span className="cine-title__mask">
          <span className="cine-title__line" data-title-line>
            {name}
          </span>
        </span>
      </h2>
    </div>
  );
}
