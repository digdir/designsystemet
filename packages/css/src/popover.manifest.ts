import type { GlobalAttributes } from './manifest.ts';

/** The attributes of everything that is placed next to a trigger. */
export interface Floating {
  /**
   * Where the element is placed relative to its trigger.
   * Use `none` to turn off positioning.
   * Needs the JavaScript in `@digdir/designsystemet-web`.
   * @default 'top'
   */
  'data-placement'?:
    | 'top'
    | 'top-start'
    | 'top-end'
    | 'right'
    | 'right-start'
    | 'right-end'
    | 'bottom'
    | 'bottom-start'
    | 'bottom-end'
    | 'left'
    | 'left-start'
    | 'left-end'
    | 'none';
  /**
   * Whether the element moves to another side when there is not enough space.
   * Needs the JavaScript in `@digdir/designsystemet-web`.
   * @default 'true'
   */
  'data-autoplacement'?: 'true' | 'false';
}

/** Content shown next to a trigger. */
export interface Popover extends Floating, GlobalAttributes {
  class: 'ds-popover';
  /**
   * The background color of the popover.
   * @default 'default'
   */
  'data-variant'?: 'default' | 'tinted';
  /** Makes the popover scroll when it is taller than the available space. */
  'data-overscroll'?: 'contain';
}

/** Attributes from `popover.css` that can be set on any element. */
export interface PopoverAttributes {
  /** With `inline`, a popover trigger is shown as part of the surrounding text. */
  'data-popover'?: 'inline';
}
