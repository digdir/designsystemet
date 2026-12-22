import type { GlobalAttributes } from './manifest.ts';

/** A small label that shows a status or a count. */
export interface Badge extends GlobalAttributes {
  class: 'ds-badge';
  /**
   * The background color of the badge.
   * @default 'base'
   */
  'data-variant'?: 'base' | 'tinted';
  /** The number or text to show in the badge. */
  'data-count'?: string;
}

/** Wraps an element and a badge, and places the badge on a corner of the element. */
export interface BadgePosition extends GlobalAttributes {
  class: 'ds-badge--position';
  /**
   * The corner the badge is placed on.
   * @default 'top-right'
   */
  'data-placement'?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';
  /**
   * The shape of the element the badge is placed on, which adjusts the position of the badge.
   * @default 'rectangle'
   */
  'data-overlap'?: 'rectangle' | 'circle';
}
