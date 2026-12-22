import type { GlobalAttributes } from './manifest.ts';

/** A group of buttons where one is selected. */
export interface ToggleGroup extends GlobalAttributes {
  class: 'ds-toggle-group';
  /**
   * The visual weight of the toggle group.
   * @default 'primary'
   */
  'data-variant'?: 'primary' | 'secondary';
}
