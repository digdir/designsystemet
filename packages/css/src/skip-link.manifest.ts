import type { GlobalAttributes } from './manifest.ts';

/** A link that lets keyboard users skip to the main content. */
export interface SkipLink extends GlobalAttributes {
  class: 'ds-skip-link';
}
