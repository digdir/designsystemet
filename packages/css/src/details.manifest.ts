import type { GlobalAttributes } from './manifest.ts';

/** A section that the user can expand and collapse. */
export interface Details extends GlobalAttributes {
  class: 'ds-details';
  /**
   * The background color of the details.
   * @default 'default'
   */
  'data-variant'?: 'default' | 'tinted';
}
