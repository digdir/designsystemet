import type { GlobalAttributes } from './manifest.ts';

/** A small label that categorises content. */
export interface Tag extends GlobalAttributes {
  class: 'ds-tag';
  /**
   * The visual style of the tag.
   * @default 'default'
   */
  'data-variant'?: 'default' | 'outline';
}
