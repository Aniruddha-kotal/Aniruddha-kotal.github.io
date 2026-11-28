'use client';

import { useEffect } from 'react';
import { READY_EVENT } from '@/lib/ready';

/** Minimum time the loader stays up so the intro reads as intentional, not a flash. */
export const MIN_LOADER_MS = 1400;
const MIN_LOADER_REDUCED_MS = 250;
/** Hard cap so a slow font or image can never keep the loader up. */
export const MAX_LOADER_MS = 3500;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function pageLoaded(): Promise<void> {
  if (document.readyState === 'complete') return Promise.resolve();
  return new Promise((resolve) => window.addEventListener('load', () => resolve(), { once: true }));
}

function fontsReady(): Promise<unknown> {
  return document.fonts?.ready ?? Promise.resolve();
}

/**
 * Marks the document as ready (`<html data-ready="true">`) when fonts and the page have loaded and
 * the minimum display time has passed, then fires the `portfolio:ready` event. The CSS in
 * Loader.module.scss reacts to the attribute to slide the loader away.
 */
export function LoaderGate() {
  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const minimum = wait(reduced ? MIN_LOADER_REDUCED_MS : MIN_LOADER_MS);
    const assets = Promise.all([fontsReady(), pageLoaded()]);

    let cancelled = false;
    Promise.race([Promise.all([minimum, assets]), wait(MAX_LOADER_MS)]).then(() => {
      if (cancelled) return;
      document.documentElement.dataset.ready = 'true';
      window.dispatchEvent(new Event(READY_EVENT));
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return null;
}
