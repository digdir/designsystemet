import type { GlobalAttributes } from './manifest.ts';

/** A message that gives the user important information. */
export interface Alert extends GlobalAttributes {
  class: 'ds-alert';
  /**
   * The severity of the alert, which sets its color and icon.
   * @default 'info'
   */
  'data-color'?: 'info' | 'success' | 'warning' | 'danger';
}
