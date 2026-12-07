'use client';

import { useEffect, useRef, useState } from 'react';
import InteractiveProductViewer from '@/components/product/InteractiveProductViewer';
import { getDict, type Locale } from '@/i18n';
import type { ShowcaseProduct } from '@/lib/content';

const DRAG = 8;

const canDraw = () => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
};

/**
 * The 3D model of the active piece. Nothing 3D loads until the 360° button asks for it; the model
 * then takes the photograph's place, and "back to the photo" puts it away.
 * Only the active piece ever has one, and it is taken down when the piece changes.
 */
export default function InteractiveViewerStage({
  product,
  locale,
  variant,
  settled,
  turned,
  onTurned,
  onOpen,
}: {
  product: ShowcaseProduct;
  locale: Locale;
  variant: string | null;
  settled: boolean;
  turned: boolean;
  onTurned: (v: boolean) => void;
  onOpen: () => void;
}) {
  const d = getDict(locale);
  const [mode, setMode] = useState<'wait' | 'load' | 'ready' | 'off'>('wait');
  const [formOnly, setFormOnly] = useState(false);
  const press = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  useEffect(() => {
    if (mode !== 'wait' || !settled || !turned) return;
    const id = window.setTimeout(() => setMode(canDraw() ? 'load' : 'off'), 0);
    return () => window.clearTimeout(id);
  }, [mode, settled, turned]);

  if (!product.model || mode === 'off') return null;
  // the chosen edition's own model, when it has one
  const editionModel = (variant && product.modelEditions[variant]) || null;
  const on = turned && mode === 'ready';
  return (
    <div className="showcase__viewer" data-on={on || undefined}>
      {mode !== 'wait' && (
        <div
          className="showcase__model"
          data-viewer=""
          onPointerDown={(e) => {
            press.current = { x: e.clientX, y: e.clientY, moved: false };
          }}
          onPointerMove={(e) => {
            const p = press.current;
            if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > DRAG) p.moved = true;
          }}
          onClick={(e) => {
            const p = press.current;
            press.current = null;
            if ((e.target as HTMLElement).closest('button')) return;
            if (p && !p.moved) onOpen(); // a click opens the product; letting go after a turn does not
          }}
        >
          <InteractiveProductViewer
            key={editionModel ?? product.model.src}
            model={editionModel ? { ...product.model, src: editionModel } : product.model}
            fallback={null}
            alt={product.title}
            labels={d.product.viewer}
            showcase={{
              variant,
              notes: product.notes,
              onReady: (plain) => {
                setFormOnly(plain);
                setMode('ready');
              },
              onTurn: () => onTurned(true),
              onFail: () => {
                onTurned(false);
                setMode('off');
              },
            }}
          />
        </div>
      )}
      <p className="showcase__turn" data-viewer="">
        {on && formOnly && <span>{d.showcase.modelNote}</span>}
        <button type="button" onClick={() => onTurned(!turned)} aria-pressed={turned}>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20 12a8 8 0 1 1-2.34-5.66M20 4v4.5h-4.5" />
          </svg>
          {turned ? d.showcase.photo : d.showcase.turn}
        </button>
      </p>
    </div>
  );
}
