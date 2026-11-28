/** Name of the event dispatched on `window` when the loader has finished and the page may animate. */
export const READY_EVENT = 'portfolio:ready';

/** True once <LoaderGate /> has marked the document as ready. */
export function isReady(doc: Document = document): boolean {
  return doc.documentElement.dataset.ready === 'true';
}

/**
 * Runs `callback` once the loader is done (immediately if it already is).
 * Returns a cleanup function. Use this to start hero animations after the intro.
 */
export function onReady(callback: () => void): () => void {
  if (isReady()) {
    callback();
    return () => {};
  }
  const handler = () => callback();
  window.addEventListener(READY_EVENT, handler, { once: true });
  return () => window.removeEventListener(READY_EVENT, handler);
}
