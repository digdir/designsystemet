import type { GlobalAttributes } from './manifest.ts';
import type { Floating } from './popover.manifest.ts';

/** A menu of actions or links shown from a trigger. */
export interface Dropdown extends Floating, GlobalAttributes {
  class: 'ds-dropdown';
  /**
   * Where the dropdown is placed relative to its trigger.
   * Use `none` to turn off positioning.
   * Needs the JavaScript in `@digdir/designsystemet-web`.
   * @default 'bottom'
   */
  'data-placement'?: Floating['data-placement'];
  /** Makes the dropdown scroll when it is taller than the available space. */
  'data-overscroll'?: 'contain';
}
