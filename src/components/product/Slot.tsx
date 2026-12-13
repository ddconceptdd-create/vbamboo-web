import Media from '@/components/Media';

export type SlotImage = { src: string; alt: string } | null;

type Props = {
  image: SlotImage;
  ratio: string;
  /** Show the whole photo inside the slot instead of filling it. */
  contain?: boolean;
  sizes: string;
  /** Shown blurred while the photo is missing, so the layout never changes. */
  blur: string | null;
  /** Filename to add to the product folder, shown on previews only. */
  hint: string | null;
  caption?: string;
  enlarge: string;
  reveal?: boolean;
  delay?: number;
  className?: string;
};

/**
 * One image slot of an editorial layout. A missing photo keeps its place as a blurred
 * tile of another photo of the piece (or a plain sand tile); previews also name the file to add.
 */
export default function Slot({ image, ratio, contain, sizes, blur, hint, caption, enlarge, reveal = true, delay = 0, className = '' }: Props) {
  if (image) {
    return (
      <button
        type="button"
        className={`slot ${className}`}
        data-zoom={image.src}
        data-zoom-alt={image.alt}
        data-zoom-caption={caption ?? image.alt}
        aria-label={`${enlarge}: ${image.alt}`}
      >
        <Media src={image.src} alt={image.alt} ratio={ratio} contain={contain} sizes={sizes} reveal={reveal} delay={delay} />
      </button>
    );
  }
  return (
    <div className={`slot slot--empty ${className}`} style={{ aspectRatio: ratio }} aria-hidden="true">
      {blur && <Media src={blur} alt="" sizes="160px" className="slot__blur" />}
      {hint && <span className="slot__hint">{hint}</span>}
    </div>
  );
}
