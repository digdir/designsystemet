import type { GlobalAttributes } from './manifest.ts';

/** A label for a form control. */
export interface Label extends GlobalAttributes {
  class: 'ds-label';
  /**
   * The font weight of the label.
   * @deprecated A label in a field now gets its font weight from the type of form control.
   */
  'data-weight'?: 'regular' | 'medium' | 'semibold';
}
