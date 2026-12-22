import type { GlobalAttributes } from './manifest.ts';

/** A placeholder shown while content is loading. */
export interface Skeleton extends GlobalAttributes {
  class: 'ds-skeleton';
  /**
   * The shape of the skeleton.
   * @default 'rectangle'
   */
  'data-variant'?: 'rectangle' | 'circle' | 'text';
  /** Placeholder text that sets the width of an empty skeleton with `data-variant="text"`. */
  'data-text'?: string;
}
