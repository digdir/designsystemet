import type { Floating } from './popover.manifest.ts';

/** Attributes from `tooltip.css` that can be set on any element. */
export interface TooltipAttributes {
  /**
   * The text of a tooltip shown when the user hovers or focuses the element.
   * Needs the JavaScript in `@digdir/designsystemet-web`.
   */
  'data-tooltip'?: string;
}

/** An element with a tooltip, which can also say where the tooltip is placed. */
export interface Tooltip extends Floating, Required<TooltipAttributes> {}
