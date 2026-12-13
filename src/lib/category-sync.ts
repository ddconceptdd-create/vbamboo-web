export const CATEGORY_EVENT = 'vb:category';

export type CategoryDetail = {
  slug: string | null;
  from: 'showcase' | 'catalog';
};

export type CategoryEvent = CustomEvent<CategoryDetail>;

declare global {
  interface WindowEventMap {
    [CATEGORY_EVENT]: CategoryEvent;
  }
}

/** Tell the other product-group picker on the page which group was chosen. */
export function announceCategory(slug: string | null, from: 'showcase' | 'catalog') {
  window.dispatchEvent(new CustomEvent<CategoryDetail>(CATEGORY_EVENT, { detail: { slug, from } }));
}
