import type { GlobalAttributes } from './manifest.ts';

/** A paragraph of text. */
export interface Paragraph extends GlobalAttributes {
  class: 'ds-paragraph';
  /** The size of the text. */
  'data-size'?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  /**
   * The line height of the text.
   * Use `long` for long texts and `short` for short ones.
   * @default 'default'
   */
  'data-variant'?: 'default' | 'long' | 'short';
}
