import type { GlobalAttributes } from './manifest.ts';

/** A window shown on top of the page. */
export interface Dialog extends GlobalAttributes {
  class: 'ds-dialog';
  /**
   * Where the dialog is shown.
   * Values other than `center` show it as a drawer from that side.
   * @default 'center'
   */
  'data-placement'?: 'center' | 'left' | 'right' | 'top' | 'bottom';
}

/** A section of a dialog, with its own padding and a divider towards the next section. */
export interface DialogBlock extends GlobalAttributes {
  class: 'ds-dialog__block';
}
