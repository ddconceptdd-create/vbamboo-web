'use client';

import { useSelection } from '@/lib/selection';

/** The version currently chosen on the page (finish · fabric/edition), read from the URL. */
export default function SelectedVersion({
  label,
  defaults,
  finishes,
  fabrics,
}: {
  label: string;
  defaults: { finish: string | null; fabric: string | null };
  finishes: { key: string; name: string }[];
  fabrics: { key: string; name: string }[];
}) {
  const sel = useSelection(defaults);
  const parts = [finishes.find((f) => f.key === sel.finish)?.name, fabrics.find((f) => f.key === sel.fabric)?.name].filter(Boolean);
  if (!parts.length) return null;
  return (
    <p className="ed-inquiry__version">
      <span>{label}</span> {parts.join(' · ')}
    </p>
  );
}
