'use client';

import { useSelection } from '@/lib/selection';
import InteractiveProductViewer from './InteractiveProductViewer';

type Props = Omit<React.ComponentProps<typeof InteractiveProductViewer>, 'showcase'> & {
  /** Edition key → its own model (ModelEdition lines in info.txt). */
  editions: Record<string, string>;
  defaultEdition: string | null;
};

/**
 * The 3D viewer of the product page, following the edition chosen in the versions section:
 * an edition with a model of its own shows that one, every other edition the product's Model.
 */
export default function EditionModelViewer({ model, editions, defaultEdition, ...rest }: Props) {
  const { fabric } = useSelection({ finish: null, fabric: defaultEdition });
  const own = (fabric && editions[fabric]) || null;
  const shown = model && own ? { ...model, src: own } : model;
  return <InteractiveProductViewer key={shown?.src ?? 'none'} model={shown} {...rest} />;
}
