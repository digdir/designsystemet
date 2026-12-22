import type { GlobalAttributes } from './manifest.ts';

/** A table. */
export interface Table extends GlobalAttributes {
  class: 'ds-table';
  /** Gives the table a rounded border. */
  'data-border'?: boolean;
  /** Highlights the row the pointer is over. */
  'data-hover'?: boolean;
  /** Keeps the header visible when the table is scrolled. */
  'data-sticky-header'?: boolean;
  /** Gives every other row a background color. */
  'data-zebra'?: boolean;
}
