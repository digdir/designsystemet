import type { GlobalAttributes } from './manifest.ts';

/** Keeps the background colors of the element when the page is printed. */
export interface PrintPreserve extends GlobalAttributes {
  class: 'ds-print-preserve';
}

/** Attributes from `base.css` that can be set on any element. */
export interface BaseAttributes {
  /**
   * The color used by the element and its descendants.
   * The values are the colors of the default theme and the severity colors; a theme can define other names.
   */
  'data-color'?:
    | 'accent'
    | 'brand1'
    | 'brand2'
    | 'neutral'
    | 'info'
    | 'success'
    | 'warning'
    | 'danger'
    | (string & {});
  /**
   * The color scheme used by the element and its descendants.
   * `auto` follows the setting of the device.
   */
  'data-color-scheme'?: 'light' | 'dark' | 'auto';
  /** The size used by the element and its descendants. */
  'data-size'?: 'sm' | 'md' | 'lg' | (string & {});
  /** The font family used by the element and its descendants. */
  'data-typography'?: 'primary' | 'secondary';
  /**
   * The id of an element that receives the click when the user clicks anywhere on this element.
   * Needs the JavaScript in `@digdir/designsystemet-web`.
   */
  'data-clickdelegatefor'?: string;
}
