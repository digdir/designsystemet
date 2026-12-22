import type { GlobalAttributes } from './manifest.ts';

/** A button, or a link that looks like a button. */
export interface Button extends GlobalAttributes {
  class: 'ds-button';
  /**
   * The visual weight of the button.
   * @default 'primary'
   */
  'data-variant'?: 'primary' | 'secondary' | 'tertiary';
  /**
   * Makes the button square.
   * Set it when the button only contains an icon.
   */
  'data-icon'?: boolean;
  /** Makes the button fill the width of its container. */
  'data-fullwidth'?: boolean;
}
