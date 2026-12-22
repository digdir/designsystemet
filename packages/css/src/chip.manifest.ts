import type { GlobalAttributes } from './manifest.ts';

/** A small interactive element for filtering or selecting. */
export interface Chip extends GlobalAttributes {
  class: 'ds-chip';
  /** Shows a remove icon in the chip. */
  'data-removable'?: boolean;
  /**
   * Whether the text in the chip can wrap to several lines.
   * @default 'nowrap'
   */
  'data-wrap'?: 'nowrap' | 'wrap';
}
