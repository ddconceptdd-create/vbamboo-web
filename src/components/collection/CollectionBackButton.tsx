export default function CollectionBackButton({ label, onBack }: { label: string; onBack: () => void }) {
  return (
    <button type="button" className="cine-back" data-back onClick={onBack}>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
        <path d="M21 12H4M10 5.5 3.5 12l6.5 6.5" />
      </svg>
      {label}
    </button>
  );
}
