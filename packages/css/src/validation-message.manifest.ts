import type { GlobalAttributes } from './manifest.ts';

/** A message about the validity of a form control. */
export interface ValidationMessage extends GlobalAttributes {
  class: 'ds-validation-message';
  /**
   * The severity of the message, which sets its color and icon.
   * @default 'danger'
   */
  'data-color'?: 'danger' | 'info' | 'success' | 'warning';
}
