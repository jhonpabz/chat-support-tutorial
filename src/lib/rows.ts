import { useEffect, type DependencyList, type RefObject } from 'react';

/** A horizontally scrolling row: fade the edges that hide items (see .fade-start/.fade-end in index.css). */
export function edgeFades(row: HTMLElement) {
  const max = row.scrollWidth - row.clientWidth;
  row.classList.toggle('fade-start', max > 1 && row.scrollLeft > 2);
  row.classList.toggle('fade-end', max > 1 && row.scrollLeft < max - 2);
}

/** Scrolls the row just enough to bring `item` clear of the faded edges. */
export function scrollRowTo(row: HTMLElement, item: Element | null) {
  if (!item || row.scrollWidth <= row.clientWidth + 1) return;
  const box = row.getBoundingClientRect();
  const r = item.getBoundingClientRect();
  if (r.left < box.left + 32) row.scrollBy({ left: r.left - box.left - 32, behavior: 'smooth' });
  else if (r.right > box.right - 32) row.scrollBy({ left: r.right - box.right + 32, behavior: 'smooth' });
}

/**
 * Keeps a row's edge fades in sync on scroll and resize. Whenever `deps` change (new content,
 * new selection), it re-measures on the next frame and, if `current` is given, scrolls that item into view.
 */
export function useEdgeFades(ref: RefObject<HTMLElement | null>, deps: DependencyList, current?: (row: HTMLElement) => Element | null) {
  useEffect(() => {
    const row = ref.current;
    if (!row) return;
    const update = () => edgeFades(row);
    row.addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    return () => { row.removeEventListener('scroll', update); removeEventListener('resize', update); };
  }, [ref]);
  useEffect(() => {
    const row = ref.current;
    if (!row) return;
    const frame = requestAnimationFrame(() => {
      if (current) scrollRowTo(row, current(row));
      edgeFades(row);
    });
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
